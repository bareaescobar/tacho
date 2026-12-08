-- H5 · Votaciones de fecha, lugar y genéricas (PLAN.md §4 y §6.7)

alter table public.plan_events drop constraint plan_events_type_check;
alter table public.plan_events add constraint plan_events_type_check check (type in (
  'plan_created','plan_updated','participant_joined','rsvp_changed','participant_dropped',
  'date_fixed','time_changed','place_changed','place_added','key_info_changed',
  'module_added','expense_added','raffle_done','secret_santa_drawn',
  'photo_added','plan_cancelled','plan_reactivated','plan_done',
  'poll_created','poll_closed'
));

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------
create table public.polls (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  kind text not null check (kind in ('date','place','generic')),
  question text not null check (char_length(question) between 1 and 120),
  is_closed boolean not null default false,
  multi_choice boolean not null default true,
  winner_option_id uuid,
  closed_at timestamptz,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- Una sola votación abierta de fecha y otra de lugar por plan.
create unique index polls_one_open_per_kind on public.polls (plan_id, kind)
  where not is_closed and kind in ('date','place');
create index polls_plan_idx on public.polls (plan_id, created_at);

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls (id) on delete cascade,
  label text check (label is null or char_length(label) between 1 and 80),
  starts_at timestamptz,
  ends_at timestamptz,
  all_day boolean not null default false,
  place_id uuid references public.plan_places (id) on delete cascade,
  sort_order int not null default 0
);

create index poll_options_poll_idx on public.poll_options (poll_id, sort_order);

alter table public.polls
  add constraint polls_winner_fk foreign key (winner_option_id)
  references public.poll_options (id) on delete set null;

create table public.poll_votes (
  option_id uuid not null references public.poll_options (id) on delete cascade,
  participant_id uuid not null references public.plan_participants (id) on delete cascade,
  answer text not null check (answer in ('yes','maybe','no')),
  updated_at timestamptz not null default now(),
  primary key (option_id, participant_id)
);

create index poll_votes_participant_idx on public.poll_votes (participant_id);

-- ---------------------------------------------------------------------------
-- RLS: las ven los del plan; se escribe solo por RPC
-- ---------------------------------------------------------------------------
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;

create or replace function public.poll_plan_id(p_poll_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select plan_id from public.polls where id = p_poll_id;
$$;

create or replace function public.option_plan_id(p_option_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select p.plan_id from public.poll_options o join public.polls p on p.id = o.poll_id
   where o.id = p_option_id;
$$;

revoke execute on function public.poll_plan_id(uuid), public.option_plan_id(uuid) from public, anon;
grant execute on function public.poll_plan_id(uuid), public.option_plan_id(uuid) to authenticated;

create policy "polls: las ven los del plan"
  on public.polls for select to authenticated
  using ((select public.is_plan_member(plan_id)));

create policy "poll_options: las ven los del plan"
  on public.poll_options for select to authenticated
  using ((select public.is_plan_member(public.poll_plan_id(poll_id))));

create policy "poll_votes: los ven los del plan"
  on public.poll_votes for select to authenticated
  using ((select public.is_plan_member(public.option_plan_id(option_id))));

revoke all on public.polls, public.poll_options, public.poll_votes from anon, authenticated;
grant select on public.polls, public.poll_options, public.poll_votes to authenticated;

-- ---------------------------------------------------------------------------
-- Estado del plan según las votaciones abiertas:
-- con votación de fecha o lugar abierta → 'proposed'; si no, draft/confirmed.
-- ---------------------------------------------------------------------------
create or replace function public._refresh_plan_status(p_plan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_open boolean;
begin
  select exists (
    select 1 from public.polls
     where plan_id = p_plan_id and not is_closed and kind in ('date','place')
  ) into v_open;

  update public.plans
     set status = case
       when v_open then 'proposed'
       when starts_at is null then 'draft'
       else 'confirmed'
     end
   where id = p_plan_id and status in ('draft','proposed','confirmed');
end;
$$;

revoke execute on function public._refresh_plan_status(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Crear votación (quien organiza).
-- p_options:
--   date    → [{"starts_at": "...", "all_day": false}, ...]
--   place   → [{"place_id": "..."}, ...]
--   generic → [{"label": "..."}, ...]
-- ---------------------------------------------------------------------------
create or replace function public.create_poll(
  p_plan_id uuid,
  p_kind text,
  p_question text,
  p_options jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_status text;
  v_poll uuid;
  v_question text := nullif(btrim(regexp_replace(coalesce(p_question, ''), '\s+', ' ', 'g')), '');
  v_count int;
  v_opt jsonb;
  v_i int := 0;
  v_place public.plan_places%rowtype;
  v_label text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  if p_kind not in ('date','place','generic') then
    raise exception 'invalid_kind' using errcode = '22023';
  end if;
  select status into v_status from public.plans where id = p_plan_id for update;
  if v_status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;
  if jsonb_typeof(p_options) <> 'array' then
    raise exception 'invalid_options' using errcode = '22023';
  end if;
  v_count := jsonb_array_length(p_options);
  if v_count not between 2 and 10 then
    raise exception 'invalid_options' using errcode = '22023';
  end if;
  if exists (select 1 from public.polls
              where plan_id = p_plan_id and kind = p_kind and not is_closed
                and p_kind in ('date','place')) then
    raise exception 'poll_already_open' using errcode = '23505';
  end if;

  v_question := coalesce(v_question, case p_kind
    when 'date' then '¿Qué día os viene bien?'
    when 'place' then '¿Dónde quedamos?'
  end);
  if v_question is null or char_length(v_question) > 120 then
    raise exception 'invalid_question' using errcode = '22023';
  end if;

  insert into public.polls (plan_id, kind, question, created_by)
  values (p_plan_id, p_kind, v_question, v_uid)
  returning id into v_poll;

  for v_opt in select * from jsonb_array_elements(p_options) loop
    v_i := v_i + 1;
    if p_kind = 'date' then
      if (v_opt ->> 'starts_at') is null then
        raise exception 'invalid_options' using errcode = '22023';
      end if;
      insert into public.poll_options (poll_id, starts_at, all_day, sort_order)
      values (v_poll, (v_opt ->> 'starts_at')::timestamptz,
              coalesce((v_opt ->> 'all_day')::boolean, false), v_i);
    elsif p_kind = 'place' then
      select * into v_place from public.plan_places
       where id = (v_opt ->> 'place_id')::uuid and plan_id = p_plan_id;
      if v_place.id is null then
        raise exception 'invalid_options' using errcode = '22023';
      end if;
      insert into public.poll_options (poll_id, label, place_id, sort_order)
      values (v_poll, left(v_place.name, 80), v_place.id, v_i);
    else
      v_label := nullif(btrim(regexp_replace(coalesce(v_opt ->> 'label', ''), '\s+', ' ', 'g')), '');
      if v_label is null or char_length(v_label) > 80 then
        raise exception 'invalid_options' using errcode = '22023';
      end if;
      insert into public.poll_options (poll_id, label, sort_order) values (v_poll, v_label, v_i);
    end if;
  end loop;

  -- Opciones repetidas (misma fecha, mismo sitio o mismo texto).
  if p_kind = 'date' and (select count(distinct (starts_at, all_day)) from public.poll_options where poll_id = v_poll) <> v_count
     or p_kind = 'place' and (select count(distinct place_id) from public.poll_options where poll_id = v_poll) <> v_count
     or p_kind = 'generic' and (select count(distinct lower(label)) from public.poll_options where poll_id = v_poll) <> v_count then
    raise exception 'duplicate_options' using errcode = '22023';
  end if;

  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, 'poll_created',
          jsonb_build_object('poll_id', v_poll, 'kind', p_kind, 'question', v_question));

  perform public._refresh_plan_status(p_plan_id);
  return v_poll;
end;
$$;

-- ---------------------------------------------------------------------------
-- Votar: Sí / Si hace falta / No en una opción (null = quitar el voto).
-- ---------------------------------------------------------------------------
create or replace function public.vote_poll(p_option_id uuid, p_answer text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_poll public.polls%rowtype;
  v_participant uuid;
  v_status text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_answer is not null and p_answer not in ('yes','maybe','no') then
    raise exception 'invalid_answer' using errcode = '22023';
  end if;
  select p.* into v_poll from public.polls p
    join public.poll_options o on o.poll_id = p.id
   where o.id = p_option_id;
  if v_poll.id is null then
    raise exception 'invalid_option' using errcode = '22023';
  end if;
  if v_poll.is_closed then
    raise exception 'poll_closed' using errcode = '22023';
  end if;
  select status into v_status from public.plans where id = v_poll.plan_id;
  if v_status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;
  select id into v_participant from public.plan_participants
   where plan_id = v_poll.plan_id and user_id = v_uid;
  if v_participant is null then
    raise exception 'not_member' using errcode = '42501';
  end if;

  if p_answer is null then
    delete from public.poll_votes where option_id = p_option_id and participant_id = v_participant;
  else
    insert into public.poll_votes (option_id, participant_id, answer)
    values (p_option_id, v_participant, p_answer)
    on conflict (option_id, participant_id)
    do update set answer = excluded.answer, updated_at = now();
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cerrar votación (quien organiza). Con opción ganadora:
--   fecha → fija plans.starts_at (evento date_fixed / time_changed);
--   lugar → pasa a lugar oficial (evento place_changed);
--   genérica → evento poll_closed con el resultado.
-- ---------------------------------------------------------------------------
create or replace function public.close_poll(p_poll_id uuid, p_option_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_poll public.polls%rowtype;
  v_opt public.poll_options%rowtype;
  v_plan public.plans%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into v_poll from public.polls where id = p_poll_id for update;
  if v_poll.id is null or not public.is_plan_organizer(v_poll.plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  if v_poll.is_closed then
    raise exception 'poll_closed' using errcode = '22023';
  end if;
  select * into v_plan from public.plans where id = v_poll.plan_id for update;
  if v_plan.status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;

  if p_option_id is not null then
    select * into v_opt from public.poll_options where id = p_option_id and poll_id = p_poll_id;
    if v_opt.id is null then
      raise exception 'invalid_option' using errcode = '22023';
    end if;
  end if;

  update public.polls
     set is_closed = true, closed_at = now(), winner_option_id = v_opt.id
   where id = p_poll_id;

  if v_opt.id is not null and v_poll.kind = 'date' then
    update public.plans
       set starts_at = v_opt.starts_at,
           all_day = v_opt.all_day,
           ends_at = case when v_opt.starts_at is distinct from starts_at then null else ends_at end
     where id = v_plan.id;
    if v_opt.starts_at is distinct from v_plan.starts_at or v_opt.all_day <> v_plan.all_day then
      insert into public.plan_events (plan_id, actor_id, type, payload)
      values (v_plan.id, v_uid,
              case when v_plan.starts_at is null then 'date_fixed' else 'time_changed' end,
              jsonb_build_object('from', v_plan.starts_at, 'to', v_opt.starts_at,
                                 'from_all_day', v_plan.all_day, 'to_all_day', v_opt.all_day,
                                 'poll_id', p_poll_id));
    end if;
  elsif v_opt.id is not null and v_poll.kind = 'place' then
    perform public._set_official_place(v_opt.place_id, v_uid);
  else
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (v_plan.id, v_uid, 'poll_closed',
            jsonb_build_object('poll_id', p_poll_id, 'kind', v_poll.kind,
                               'question', v_poll.question, 'winner', v_opt.label));
  end if;

  perform public._refresh_plan_status(v_plan.id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Borrar votación (quien organiza).
-- ---------------------------------------------------------------------------
create or replace function public.delete_poll(p_poll_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan uuid := public.poll_plan_id(p_poll_id);
begin
  if v_plan is null or not public.is_plan_organizer(v_plan) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  delete from public.polls where id = p_poll_id;
  perform public._refresh_plan_status(v_plan);
end;
$$;

revoke execute on function public.create_poll(uuid, text, text, jsonb) from public, anon;
revoke execute on function public.vote_poll(uuid, text) from public, anon;
revoke execute on function public.close_poll(uuid, uuid) from public, anon;
revoke execute on function public.delete_poll(uuid) from public, anon;
grant execute on function public.create_poll(uuid, text, text, jsonb) to authenticated;
grant execute on function public.vote_poll(uuid, text) to authenticated;
grant execute on function public.close_poll(uuid, uuid) to authenticated;
grant execute on function public.delete_poll(uuid) to authenticated;
