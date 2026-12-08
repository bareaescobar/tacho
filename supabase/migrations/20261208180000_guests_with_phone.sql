-- Invitados con teléfono (elegidos de la agenda) y añadir personas a un plan ya creado.

-- create_plan pasa a recibir los invitados como jsonb: [{"name": "Ana", "phone": "+34600..."}]
drop function if exists public.create_plan(text, text, text, timestamptz, boolean, text[], uuid[]);

-- Inserta participantes (personas con cuenta e invitados) en un plan. Interno.
create or replace function public._add_participants(
  p_plan_id uuid,
  p_actor uuid,
  p_guests jsonb,
  p_member_ids uuid[]
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member uuid;
  v_guest jsonb;
  v_name text;
  v_phone text;
  v_count int := 0;
begin
  if coalesce(jsonb_array_length(p_guests), 0) + coalesce(array_length(p_member_ids, 1), 0) > 50 then
    raise exception 'too_many_guests' using errcode = '22023';
  end if;

  -- Personas con cuenta: solo si el actor ya comparte algún plan con ellas.
  foreach v_member in array coalesce(p_member_ids, '{}') loop
    if v_member <> p_actor and public.shares_plan_with(v_member) then
      insert into public.plan_participants (plan_id, user_id)
      values (p_plan_id, v_member)
      on conflict (plan_id, user_id) do nothing;
      if found then v_count := v_count + 1; end if;
    end if;
  end loop;

  for v_guest in select * from jsonb_array_elements(coalesce(p_guests, '[]'::jsonb)) loop
    v_name := left(btrim(regexp_replace(coalesce(v_guest ->> 'name', ''), '\s+', ' ', 'g')), 40);
    v_phone := nullif(btrim(coalesce(v_guest ->> 'phone', '')), '');
    if v_phone is not null and v_phone !~ '^\+[1-9][0-9]{6,14}$' then
      v_phone := null;
    end if;
    if v_name <> '' then
      insert into public.plan_participants (plan_id, guest_name, guest_phone)
      values (p_plan_id, v_name, v_phone);
      v_count := v_count + 1;
    end if;
  end loop;

  return v_count;
end;
$$;

revoke execute on function public._add_participants(uuid, uuid, jsonb, uuid[]) from public, anon, authenticated;

create or replace function public.create_plan(
  p_title text,
  p_emoji text default null,
  p_template_key text default 'quick',
  p_starts_at timestamptz default null,
  p_all_day boolean default false,
  p_guests jsonb default '[]'::jsonb,
  p_member_ids uuid[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_plan_id uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'anonymous_cannot_create' using errcode = '42501';
  end if;

  insert into public.plans (title, emoji, template_key, status, starts_at, all_day, created_by)
  values (
    btrim(p_title),
    nullif(btrim(p_emoji), ''),
    coalesce(p_template_key, 'quick'),
    case when p_starts_at is null then 'draft' else 'confirmed' end,
    p_starts_at,
    coalesce(p_all_day, false) and p_starts_at is not null,
    v_uid
  )
  returning id into v_plan_id;

  insert into public.plan_participants (plan_id, user_id, role, rsvp, responded_at)
  values (v_plan_id, v_uid, 'organizer', 'going', now());

  perform public._add_participants(v_plan_id, v_uid, p_guests, p_member_ids);

  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (v_plan_id, v_uid, 'plan_created', jsonb_build_object('title', btrim(p_title)));

  return v_plan_id;
end;
$$;

-- Añadir personas a un plan existente (quien organiza).
create or replace function public.add_participants(
  p_plan_id uuid,
  p_guests jsonb default '[]'::jsonb,
  p_member_ids uuid[] default '{}'
)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_status text;
  v_count int;
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  select status into v_status from public.plans where id = p_plan_id;
  if v_status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;
  v_count := public._add_participants(p_plan_id, v_uid, p_guests, p_member_ids);
  if v_count > 0 then
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (p_plan_id, v_uid, 'participant_joined', jsonb_build_object('count', v_count));
  end if;
  return v_count;
end;
$$;

-- Quitar a alguien del plan (quien organiza; nunca a otro organizador).
create or replace function public.remove_participant(p_participant_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.plan_participants%rowtype;
begin
  select * into v_row from public.plan_participants where id = p_participant_id;
  if v_row.id is null or not public.is_plan_organizer(v_row.plan_id) or v_row.role = 'organizer' then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  delete from public.plan_participants where id = p_participant_id;
end;
$$;

revoke execute on function public.create_plan(text, text, text, timestamptz, boolean, jsonb, uuid[]) from public, anon;
revoke execute on function public.add_participants(uuid, jsonb, uuid[]) from public, anon;
revoke execute on function public.remove_participant(uuid) from public, anon;
grant execute on function public.create_plan(text, text, text, timestamptz, boolean, jsonb, uuid[]) to authenticated;
grant execute on function public.add_participants(uuid, jsonb, uuid[]) to authenticated;
grant execute on function public.remove_participant(uuid) to authenticated;
