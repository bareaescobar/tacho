-- H14 "Me apetece…" (PLAN.md §6.15): plan espontáneo a una cuadrilla.
-- Con CRAVING_MIN_PEOPLE (2, contando a quien lo propone) se convierte en plan
-- confirmado. Caduca una hora después de la hora propuesta.
-- Misma regla que src/lib/cravings/index.ts.

create table public.cravings (
  id uuid primary key default gen_random_uuid(),
  crew_id uuid not null references public.crews (id) on delete cascade,
  created_by uuid not null references public.profiles (id) on delete cascade,
  emoji text check (emoji is null or char_length(emoji) <= 16),
  what text not null check (char_length(what) between 2 and 60),
  place_hint text check (place_hint is null or char_length(place_hint) <= 60),
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  plan_id uuid references public.plans (id) on delete set null,
  cancelled_at timestamptz,
  created_at timestamptz not null default now()
);
create index cravings_crew_idx on public.cravings (crew_id, expires_at desc);

create table public.craving_joins (
  craving_id uuid not null references public.cravings (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (craving_id, user_id)
);
create index craving_joins_user_idx on public.craving_joins (user_id);

alter table public.cravings enable row level security;
alter table public.craving_joins enable row level security;
create policy "cravings: los ve la cuadrilla" on public.cravings
  for select to authenticated using ((select public.is_crew_member(crew_id)));
create policy "craving_joins: los ve la cuadrilla" on public.craving_joins
  for select to authenticated using (
    exists (select 1 from public.cravings c
             where c.id = craving_id and (select public.is_crew_member(c.crew_id))));
revoke all on public.cravings, public.craving_joins from anon, authenticated;
grant select on public.cravings, public.craving_joins to authenticated;

-- Lanzar un "Me apetece…".
create or replace function public.create_craving(
  p_crew_id uuid,
  p_emoji text,
  p_what text,
  p_where text,
  p_starts_at timestamptz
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
begin
  if v_uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'account_required' using errcode = '42501';
  end if;
  if not public.is_crew_member(p_crew_id) then
    raise exception 'not_crew_member' using errcode = '42501';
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
  return v_id;
end;
$$;

-- "Me apunto". Devuelve el plan si ya lo es (o lo acaba de ser).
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
  if v_c.id is null or not public.is_crew_member(v_c.crew_id) then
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

-- "Ya no me apunto" (solo mientras no es plan; después se responde en el plan).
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
  if v_c.id is null or not public.is_crew_member(v_c.crew_id) then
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

revoke execute on function public.create_craving(uuid, text, text, text, timestamptz) from public, anon;
revoke execute on function public.join_craving(uuid) from public, anon;
revoke execute on function public.leave_craving(uuid) from public, anon;
grant execute on function public.create_craving(uuid, text, text, text, timestamptz) to authenticated;
grant execute on function public.join_craving(uuid) to authenticated;
grant execute on function public.leave_craving(uuid) to authenticated;
