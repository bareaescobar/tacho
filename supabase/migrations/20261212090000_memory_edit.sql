-- Personas recordadas y recuerdos editables.
-- 1) get_past_guests(): invitados sin cuenta de mis planes (como organizador),
--    para ofrecerlos al crear otro plan. Con teléfono: solo quien organiza lo ve.
-- 2) edit_memory(): quien organiza corrige un plan terminado (título, sitio
--    oficial y quién fue). No avisa a nadie: es el diario.

create or replace function public.get_past_guests(p_limit int default 30)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', r.name, 'phone', r.phone)
                            order by r.last_at desc), '[]'::jsonb)
    from (
      select g.name, g.phone, g.last_at
        from (
          select distinct on (lower(pp.guest_name))
                 pp.guest_name as name, pp.guest_phone as phone, pp.created_at as last_at
            from public.plan_participants pp
            join public.plan_participants me
              on me.plan_id = pp.plan_id
             and me.user_id = (select auth.uid())
             and me.role in ('organizer','co_organizer')
           where pp.user_id is null
             and pp.guest_name is not null
           order by lower(pp.guest_name), pp.created_at desc
        ) g
       order by g.last_at desc
       limit greatest(1, least(coalesce(p_limit, 30), 60))
    ) r;
$$;

revoke execute on function public.get_past_guests(int) from public, anon;
grant execute on function public.get_past_guests(int) to authenticated;

-- Añadir gente a un recuerdo no debe mandar avisos de invitación.
create or replace function public._push_on_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if new.user_id is not null and new.user_id is distinct from v_actor
     and not exists (select 1 from public.plans where id = new.plan_id and status = 'done') then
    perform public._push_notify(jsonb_build_object(
      'type', 'invite', 'plan_id', new.plan_id, 'actor_id', v_actor,
      'payload', jsonb_build_object('user_id', new.user_id)));
  end if;
  return null;
end;
$$;
revoke execute on function public._push_on_participant() from public, anon, authenticated;

create or replace function public.edit_memory(
  p_plan_id uuid,
  p_title text,
  p_place_name text,
  p_place_address text,
  p_attended uuid[],
  p_new_guests jsonb default '[]'::jsonb,
  p_new_members uuid[] default '{}'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_plan public.plans%rowtype;
  v_title text := btrim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g'));
  v_place text := left(btrim(regexp_replace(coalesce(p_place_name, ''), '\s+', ' ', 'g')), 120);
  v_address text := nullif(left(btrim(coalesce(p_place_address, '')), 300), '');
  v_official public.plan_places%rowtype;
  v_changes text[] := '{}';
  v_changed int;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  if char_length(v_title) not between 1 and 80 then
    raise exception 'invalid_title' using errcode = '22023';
  end if;

  select * into v_plan from public.plans where id = p_plan_id for update;
  if v_plan.status <> 'done' then
    raise exception 'plan_not_done' using errcode = '22023';
  end if;

  if v_title <> v_plan.title then
    update public.plans set title = v_title where id = p_plan_id;
    v_changes := array_append(v_changes, 'title');
  end if;

  -- Sitio oficial: se corrige o se crea. Vacío = se deja como estaba.
  if v_place <> '' then
    select * into v_official from public.plan_places where plan_id = p_plan_id and is_official;
    if v_official.id is null then
      insert into public.plan_places (plan_id, name, address, kind, is_official, created_by)
      values (p_plan_id, v_place, v_address, 'venue', true, v_uid);
      v_changes := array_append(v_changes, 'place');
    elsif v_official.name <> v_place or v_official.address is distinct from v_address then
      update public.plan_places
         set name = v_place,
             address = v_address,
             -- Si cambia el sitio, las coordenadas viejas ya no valen.
             lat = case when v_official.name <> v_place then null else lat end,
             lng = case when v_official.name <> v_place then null else lng end,
             maps_url = case when v_official.name <> v_place then null else maps_url end
       where id = v_official.id;
      v_changes := array_append(v_changes, 'place');
    end if;
  end if;

  -- Quién fue: los marcados "van"; el resto, "no fue". Sin tocar "un rato" si fue.
  update public.plan_participants
     set rsvp = case when id = any(coalesce(p_attended, '{}')) then 'going' else 'not_going' end
   where plan_id = p_plan_id
     and (rsvp in ('going','partial')) <> (id = any(coalesce(p_attended, '{}')));
  get diagnostics v_changed = row_count;
  if v_changed > 0 then v_changes := array_append(v_changes, 'attendance'); end if;

  -- Gente que vino y no estaba en el plan: entra ya como que fue.
  if public._add_participants(p_plan_id, v_uid, p_new_guests, p_new_members) > 0 then
    update public.plan_participants
       set rsvp = 'going', responded_at = now()
     where plan_id = p_plan_id and created_at = now() and rsvp = 'pending';
    v_changes := array_append(v_changes, 'people');
  end if;

  if array_length(v_changes, 1) > 0 then
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (p_plan_id, v_uid, 'plan_updated',
            jsonb_build_object('memory', true, 'changes', to_jsonb(v_changes)));
  end if;
end;
$$;

revoke execute on function public.edit_memory(uuid, text, text, text, uuid[], jsonb, uuid[]) from public, anon;
grant execute on function public.edit_memory(uuid, text, text, text, uuid[], jsonb, uuid[]) to authenticated;
