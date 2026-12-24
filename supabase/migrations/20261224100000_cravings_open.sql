-- «Me apetece…» para una cuadrilla, para gente suelta o para ambas.
--  · cravings.crew_id pasa a ser opcional.
--  · craving_invites: personas con cuenta a las que va dirigido (elegidas o que
--    han abierto el enlace). El id del «me apetece» es largo y no se adivina:
--    abrir el enlace equivale a estar invitado, como con los planes.

alter table public.cravings alter column crew_id drop not null;

create table public.craving_invites (
  craving_id uuid not null references public.cravings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (craving_id, user_id)
);
create index craving_invites_user_idx on public.craving_invites (user_id);
alter table public.craving_invites enable row level security;
revoke all on public.craving_invites from anon, authenticated;
-- Sin lectura directa: se usa dentro de can_see_craving.

create or replace function public.can_see_craving(p_craving_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.cravings c
     where c.id = p_craving_id
       and (c.created_by = (select auth.uid())
            or (c.crew_id is not null and public.is_crew_member(c.crew_id))
            or exists (select 1 from public.craving_invites i
                        where i.craving_id = c.id and i.user_id = (select auth.uid()))
            or exists (select 1 from public.craving_joins j
                        where j.craving_id = c.id and j.user_id = (select auth.uid())))
  );
$$;
revoke execute on function public.can_see_craving(uuid) from public, anon;
grant execute on function public.can_see_craving(uuid) to authenticated;

drop policy if exists "cravings: los ven los de la cuadrilla" on public.cravings;
drop policy if exists "craving_joins: los ven los de la cuadrilla" on public.craving_joins;
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
            where schemaname = 'public' and tablename in ('cravings', 'craving_joins')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;
create policy "cravings: los ve su gente" on public.cravings
  for select to authenticated using ((select public.can_see_craving(id)));
create policy "craving_joins: los ve su gente" on public.craving_joins
  for select to authenticated using ((select public.can_see_craving(craving_id)));

-- Abrir el enlace: quien lo abre pasa a verlo (si sigue vivo).
create or replace function public.open_craving(p_craving_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_c public.cravings%rowtype;
begin
  if v_uid is null then return false; end if;
  select * into v_c from public.cravings where id = p_craving_id;
  if v_c.id is null then return false; end if;
  if public.can_see_craving(v_c.id) then return true; end if;
  if v_c.cancelled_at is not null or (v_c.expires_at <= now() and v_c.plan_id is null) then
    return false;
  end if;
  insert into public.craving_invites (craving_id, user_id) values (v_c.id, v_uid)
  on conflict do nothing;
  return true;
end;
$$;
revoke execute on function public.open_craving(uuid) from public, anon;
grant execute on function public.open_craving(uuid) to authenticated;

drop function if exists public.create_craving(uuid, text, text, text, timestamptz);
create or replace function public.create_craving(
  p_crew_id uuid,
  p_emoji text,
  p_what text,
  p_where text,
  p_starts_at timestamptz,
  p_user_ids uuid[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_what text := btrim(regexp_replace(coalesce(p_what, ''), '\s+', ' ', 'g'));
  v_where text := nullif(btrim(regexp_replace(coalesce(p_where, ''), '\s+', ' ', 'g')), '');
  v_id uuid;
  v_user uuid;
begin
  if v_uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'account_required' using errcode = '42501';
  end if;
  if p_crew_id is not null and not public.is_crew_member(p_crew_id) then
    raise exception 'not_crew_member' using errcode = '42501';
  end if;
  if cardinality(coalesce(p_user_ids, '{}')) > 50 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  if char_length(v_what) not between 2 and 60 or char_length(coalesce(v_where, '')) > 60 then
    raise exception 'invalid_craving' using errcode = '22023';
  end if;
  if p_starts_at is null
     or p_starts_at < now() - interval '15 minutes'
     or p_starts_at > now() + interval '12 hours' then
    raise exception 'invalid_time' using errcode = '22023';
  end if;
  if (select count(*) from public.cravings
       where created_by = v_uid and cancelled_at is null and expires_at > now()) >= 3 then
    raise exception 'too_many_cravings' using errcode = '22023';
  end if;

  insert into public.cravings (crew_id, created_by, emoji, what, place_hint, starts_at, expires_at)
  values (p_crew_id, v_uid, nullif(btrim(p_emoji), ''), v_what, v_where,
          p_starts_at, p_starts_at + interval '1 hour')
  returning id into v_id;
  insert into public.craving_joins (craving_id, user_id) values (v_id, v_uid);
  foreach v_user in array coalesce(p_user_ids, '{}') loop
    continue when v_user = v_uid or not public._knows_person(v_user);
    insert into public.craving_invites (craving_id, user_id) values (v_id, v_user)
    on conflict do nothing;
  end loop;
  return v_id;
end;
$$;

create or replace function public.join_craving(p_craving_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_c public.cravings%rowtype;
  v_people int;
  v_plan uuid;
  v_title text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into v_c from public.cravings where id = p_craving_id for update;
  if v_c.id is null or not public.can_see_craving(v_c.id) then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if v_c.cancelled_at is not null or v_c.expires_at <= now() then
    raise exception 'craving_closed' using errcode = '22023';
  end if;

  insert into public.craving_joins (craving_id, user_id) values (v_c.id, v_uid)
  on conflict do nothing;

  v_plan := v_c.plan_id;
  if v_plan is null then
    select count(*) into v_people from public.craving_joins where craving_id = v_c.id;
    if v_people < 2 then
      return null;
    end if;

    v_title := left(upper(left(v_c.what, 1)) || substr(v_c.what, 2), 80);
    insert into public.plans (title, emoji, template_key, status, starts_at, all_day, crew_id, created_by)
    values (v_title, v_c.emoji, 'quick', 'confirmed', v_c.starts_at, false, v_c.crew_id, v_c.created_by)
    returning id into v_plan;
    update public.cravings set plan_id = v_plan where id = v_c.id;

    insert into public.plan_participants (plan_id, user_id, role, rsvp, responded_at)
    select v_plan, j.user_id,
           case when j.user_id = v_c.created_by then 'organizer' else 'guest' end,
           'going', j.created_at
      from public.craving_joins j
     where j.craving_id = v_c.id;

    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (v_plan, v_c.created_by, 'plan_created',
            jsonb_build_object('title', v_title, 'from', 'craving',
                               'place_hint', v_c.place_hint));
  elsif not exists (select 1 from public.plan_participants where plan_id = v_plan and user_id = v_uid) then
    insert into public.plan_participants (plan_id, user_id, role, rsvp, responded_at)
    values (v_plan, v_uid, 'guest', 'going', now());
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (v_plan, v_uid, 'participant_joined', jsonb_build_object('via', 'craving'));
  end if;
  return v_plan;
end;
$$;

create or replace function public.leave_craving(p_craving_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_c public.cravings%rowtype;
begin
  select * into v_c from public.cravings where id = p_craving_id for update;
  if v_c.id is null or not public.can_see_craving(v_c.id) then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if v_c.plan_id is not null then
    raise exception 'already_plan' using errcode = '22023';
  end if;
  if v_c.created_by = v_uid then
    update public.cravings set cancelled_at = now() where id = v_c.id;
  else
    delete from public.craving_joins where craving_id = v_c.id and user_id = v_uid;
  end if;
end;
$$;

revoke execute on function public.create_craving(uuid, text, text, text, timestamptz, uuid[]) from public, anon;
grant execute on function public.create_craving(uuid, text, text, text, timestamptz, uuid[]) to authenticated;
