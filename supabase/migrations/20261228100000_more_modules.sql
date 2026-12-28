-- H22 · Más módulos: playlist, porras, frases del plan, cápsula del tiempo y turnos de ronda.
-- Lecturas por RLS (los del plan); escrituras por RPC, comprobando que el módulo está puesto.

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------
create table public.playlist_songs (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  added_by uuid references public.plan_participants (id) on delete set null,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  url text check (url is null or (char_length(url) <= 500 and url ~ '^https://')),
  created_at timestamptz not null default now()
);
create index playlist_songs_plan on public.playlist_songs (plan_id, created_at);

create table public.porras (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  created_by uuid references public.plan_participants (id) on delete set null,
  question text not null check (char_length(btrim(question)) between 1 and 140),
  result text check (result is null or char_length(result) <= 80),
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
create index porras_plan on public.porras (plan_id, created_at);

-- Apuestas: secretas hasta que se cierra la porra (se leen por get_porras).
create table public.porra_guesses (
  porra_id uuid not null references public.porras (id) on delete cascade,
  participant_id uuid not null references public.plan_participants (id) on delete cascade,
  guess text not null check (char_length(btrim(guess)) between 1 and 80),
  created_at timestamptz not null default now(),
  primary key (porra_id, participant_id)
);

create table public.plan_quotes (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  added_by uuid references public.plan_participants (id) on delete set null,
  quote text not null check (char_length(btrim(quote)) between 1 and 200),
  said_by text check (said_by is null or char_length(said_by) <= 60),
  created_at timestamptz not null default now()
);
create index plan_quotes_plan on public.plan_quotes (plan_id, created_at);

create table public.time_capsules (
  plan_id uuid primary key references public.plans (id) on delete cascade,
  open_at timestamptz not null,
  updated_at timestamptz not null default now()
);

-- Mensajes de la cápsula: cada uno ve el suyo; los demás, al abrirse (get_capsule).
create table public.capsule_messages (
  participant_id uuid primary key references public.plan_participants (id) on delete cascade,
  plan_id uuid not null,
  user_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  updated_at timestamptz not null default now()
);
create index capsule_messages_plan on public.capsule_messages (plan_id);

create table public.plan_rounds (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  paid_by uuid not null references public.plan_participants (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index plan_rounds_plan on public.plan_rounds (plan_id, created_at);

alter table public.playlist_songs enable row level security;
alter table public.porras enable row level security;
alter table public.porra_guesses enable row level security;
alter table public.plan_quotes enable row level security;
alter table public.time_capsules enable row level security;
alter table public.capsule_messages enable row level security;
alter table public.plan_rounds enable row level security;

create policy "playlist_songs: los del plan" on public.playlist_songs
  for select to authenticated using (public.is_plan_member(plan_id));
create policy "porras: los del plan" on public.porras
  for select to authenticated using (public.is_plan_member(plan_id));
create policy "porra_guesses: solo la mía" on public.porra_guesses
  for select to authenticated
  using (participant_id = (select public._my_participant_id(
    (select p.plan_id from public.porras p where p.id = porra_id))));
create policy "plan_quotes: los del plan" on public.plan_quotes
  for select to authenticated using (public.is_plan_member(plan_id));
create policy "time_capsules: los del plan" on public.time_capsules
  for select to authenticated using (public.is_plan_member(plan_id));
create policy "capsule_messages: solo el mío" on public.capsule_messages
  for select to authenticated using (user_id = (select auth.uid()));
create policy "plan_rounds: los del plan" on public.plan_rounds
  for select to authenticated using (public.is_plan_member(plan_id));

revoke all on public.playlist_songs, public.porras, public.porra_guesses, public.plan_quotes,
  public.time_capsules, public.capsule_messages, public.plan_rounds from anon, authenticated;
grant select on public.playlist_songs, public.porras, public.porra_guesses, public.plan_quotes,
  public.time_capsules, public.capsule_messages, public.plan_rounds to authenticated;

-- Comprobación común: estoy en el plan, el módulo está puesto y el plan no está cancelado.
create or replace function public._module_actor(p_plan_id uuid, p_key text)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me uuid := public._my_participant_id(p_plan_id);
begin
  if v_me is null then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform public._assert_module(p_plan_id, p_key);
  perform public._assert_plan_not_cancelled(p_plan_id);
  return v_me;
end;
$$;

-- ---------------------------------------------------------------------------
-- Playlist
-- ---------------------------------------------------------------------------
create or replace function public.add_song(p_plan_id uuid, p_title text, p_url text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := public._module_actor(p_plan_id, 'playlist');
begin
  insert into public.playlist_songs (plan_id, added_by, title, url)
  values (p_plan_id, v_me, btrim(p_title), nullif(btrim(coalesce(p_url, '')), ''));
end; $$;

create or replace function public.remove_song(p_song_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_plan uuid; v_by uuid; v_me uuid;
begin
  select plan_id, added_by into v_plan, v_by from public.playlist_songs where id = p_song_id;
  if v_plan is null then return; end if;
  v_me := public._module_actor(v_plan, 'playlist');
  if v_by is distinct from v_me and not public.is_plan_organizer(v_plan) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  delete from public.playlist_songs where id = p_song_id;
end; $$;

-- ---------------------------------------------------------------------------
-- Porras
-- ---------------------------------------------------------------------------
create or replace function public.create_porra(p_plan_id uuid, p_question text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_me uuid := public._module_actor(p_plan_id, 'porras'); v_id uuid;
begin
  if (select count(*) from public.porras where plan_id = p_plan_id) >= 20 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  insert into public.porras (plan_id, created_by, question)
  values (p_plan_id, v_me, btrim(p_question)) returning id into v_id;
  return v_id;
end; $$;

create or replace function public.save_porra_guess(p_porra_id uuid, p_guess text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_plan uuid; v_closed timestamptz; v_me uuid;
begin
  select plan_id, closed_at into v_plan, v_closed from public.porras where id = p_porra_id;
  if v_plan is null then raise exception 'not_found' using errcode = '22023'; end if;
  v_me := public._module_actor(v_plan, 'porras');
  if v_closed is not null then raise exception 'porra_closed' using errcode = '22023'; end if;
  insert into public.porra_guesses (porra_id, participant_id, guess)
  values (p_porra_id, v_me, btrim(p_guess))
  on conflict (porra_id, participant_id) do update set guess = excluded.guess, created_at = now();
end; $$;

-- Cerrar con el resultado (o reabrir con null). Quien la creó o quien organiza.
create or replace function public.close_porra(p_porra_id uuid, p_result text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_plan uuid; v_by uuid; v_me uuid;
begin
  select plan_id, created_by into v_plan, v_by from public.porras where id = p_porra_id;
  if v_plan is null then raise exception 'not_found' using errcode = '22023'; end if;
  v_me := public._module_actor(v_plan, 'porras');
  if v_by is distinct from v_me and not public.is_plan_organizer(v_plan) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  update public.porras
     set result = nullif(btrim(coalesce(p_result, '')), ''),
         closed_at = case when nullif(btrim(coalesce(p_result, '')), '') is null then null else now() end
   where id = p_porra_id;
end; $$;

create or replace function public.delete_porra(p_porra_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_plan uuid; v_by uuid; v_me uuid;
begin
  select plan_id, created_by into v_plan, v_by from public.porras where id = p_porra_id;
  if v_plan is null then return; end if;
  v_me := public._module_actor(v_plan, 'porras');
  if v_by is distinct from v_me and not public.is_plan_organizer(v_plan) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  delete from public.porras where id = p_porra_id;
end; $$;

-- Las porras del plan: quién ha apostado siempre; qué ha apostado cada uno, solo al cerrarse.
create or replace function public.get_porras(p_plan_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when not public.is_plan_member(p_plan_id) then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', p.id, 'question', p.question, 'result', p.result, 'closed_at', p.closed_at,
      'created_by', p.created_by,
      'guesses', coalesce((
        select jsonb_agg(jsonb_build_object(
          'participant_id', g.participant_id,
          'guess', case when p.closed_at is not null
                          or g.participant_id = public._my_participant_id(p_plan_id)
                        then g.guess end)
          order by g.created_at)
          from public.porra_guesses g where g.porra_id = p.id), '[]'::jsonb)
    ) order by p.created_at)
    from public.porras p where p.plan_id = p_plan_id), '[]'::jsonb) end;
$$;

-- ---------------------------------------------------------------------------
-- Frases del plan
-- ---------------------------------------------------------------------------
create or replace function public.add_quote(p_plan_id uuid, p_quote text, p_said_by text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := public._module_actor(p_plan_id, 'quotes');
begin
  insert into public.plan_quotes (plan_id, added_by, quote, said_by)
  values (p_plan_id, v_me, btrim(p_quote), nullif(btrim(coalesce(p_said_by, '')), ''));
end; $$;

create or replace function public.delete_quote(p_quote_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_plan uuid; v_by uuid; v_me uuid;
begin
  select plan_id, added_by into v_plan, v_by from public.plan_quotes where id = p_quote_id;
  if v_plan is null then return; end if;
  v_me := public._module_actor(v_plan, 'quotes');
  if v_by is distinct from v_me and not public.is_plan_organizer(v_plan) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  delete from public.plan_quotes where id = p_quote_id;
end; $$;

-- ---------------------------------------------------------------------------
-- Cápsula del tiempo
-- ---------------------------------------------------------------------------
create or replace function public.set_capsule_open_at(p_plan_id uuid, p_open_at timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._module_actor(p_plan_id, 'time_capsule');
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  if p_open_at is null or p_open_at < now() + interval '1 day' or p_open_at > now() + interval '20 years' then
    raise exception 'invalid_date' using errcode = '22023';
  end if;
  insert into public.time_capsules (plan_id, open_at) values (p_plan_id, p_open_at)
  on conflict (plan_id) do update set open_at = excluded.open_at, updated_at = now();
end; $$;

create or replace function public.save_capsule_message(p_plan_id uuid, p_body text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_me uuid := public._module_actor(p_plan_id, 'time_capsule');
begin
  if exists (select 1 from public.time_capsules where plan_id = p_plan_id and open_at <= now()) then
    raise exception 'capsule_open' using errcode = '22023';
  end if;
  if nullif(btrim(coalesce(p_body, '')), '') is null then
    delete from public.capsule_messages where participant_id = v_me;
  else
    insert into public.capsule_messages (participant_id, plan_id, user_id, body)
    values (v_me, p_plan_id, (select auth.uid()), btrim(p_body))
    on conflict (participant_id) do update set body = excluded.body, updated_at = now();
  end if;
end; $$;

-- Fecha, cuántos han escrito, el mío y, si ya se abrió, todos.
create or replace function public.get_capsule(p_plan_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select case when not public.is_plan_member(p_plan_id) then null else jsonb_build_object(
    'open_at', (select open_at from public.time_capsules where plan_id = p_plan_id),
    'count', (select count(*) from public.capsule_messages where plan_id = p_plan_id),
    'mine', (select body from public.capsule_messages
              where participant_id = public._my_participant_id(p_plan_id)),
    'messages', case when exists (select 1 from public.time_capsules
                                   where plan_id = p_plan_id and open_at <= now())
      then coalesce((select jsonb_agg(jsonb_build_object('participant_id', m.participant_id, 'body', m.body)
                                      order by m.updated_at)
                       from public.capsule_messages m where m.plan_id = p_plan_id), '[]'::jsonb)
      end
  ) end;
$$;

-- ---------------------------------------------------------------------------
-- Turnos de ronda
-- ---------------------------------------------------------------------------
create or replace function public.log_round(p_plan_id uuid, p_participant_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._module_actor(p_plan_id, 'rounds');
  if not exists (select 1 from public.plan_participants where id = p_participant_id and plan_id = p_plan_id) then
    raise exception 'unknown_participant' using errcode = '22023';
  end if;
  insert into public.plan_rounds (plan_id, paid_by) values (p_plan_id, p_participant_id);
end; $$;

create or replace function public.undo_round(p_plan_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public._module_actor(p_plan_id, 'rounds');
  delete from public.plan_rounds where id = (
    select id from public.plan_rounds where plan_id = p_plan_id order by created_at desc limit 1);
end; $$;

-- ---------------------------------------------------------------------------
-- Permisos
-- ---------------------------------------------------------------------------
revoke execute on function public._module_actor(uuid, text) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array[
    'add_song(uuid,text,text)', 'remove_song(uuid)', 'create_porra(uuid,text)',
    'save_porra_guess(uuid,text)', 'close_porra(uuid,text)', 'delete_porra(uuid)',
    'get_porras(uuid)', 'add_quote(uuid,text,text)', 'delete_quote(uuid)',
    'set_capsule_open_at(uuid,timestamptz)', 'save_capsule_message(uuid,text)',
    'get_capsule(uuid)', 'log_round(uuid,uuid)', 'undo_round(uuid)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- Los módulos nuevos se pueden añadir al plan.
create or replace function public.add_module(p_plan_id uuid, p_module_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  perform public._assert_plan_open(p_plan_id);
  if p_module_key not in ('bring_list','expenses','raffle','car_rides','secret_santa','gift_pot',
                          'playlist','porras','quotes','time_capsule','rounds') then
    raise exception 'unknown_module' using errcode = '22023';
  end if;
  insert into public.plan_modules (plan_id, module_key, sort_order)
  values (p_plan_id, p_module_key,
          coalesce((select max(sort_order) + 1 from public.plan_modules where plan_id = p_plan_id), 0))
  on conflict (plan_id, module_key) do update set enabled = true;
  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, 'module_added', jsonb_build_object('module', p_module_key));
end;
$$;

notify pgrst, 'reload schema';
