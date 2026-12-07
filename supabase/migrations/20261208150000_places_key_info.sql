-- H3 · Lugares e info clave (PLAN.md §4 y §6.3)

-- ---------------------------------------------------------------------------
-- plan_places: un único lugar oficial por plan
-- ---------------------------------------------------------------------------
create table public.plan_places (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  address text check (address is null or char_length(address) <= 300),
  lat double precision check (lat is null or lat between -90 and 90),
  lng double precision check (lng is null or lng between -180 and 180),
  maps_url text check (maps_url is null or (char_length(maps_url) <= 1000 and maps_url ~ '^https?://')),
  kind text not null default 'venue' check (kind in ('venue','meeting_point','stop','accommodation')),
  is_official boolean not null default false,
  notes text check (notes is null or char_length(notes) <= 300),
  sort_order int not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check ((lat is null) = (lng is null))
);

create unique index one_official_place on public.plan_places (plan_id) where is_official;
create index plan_places_plan_idx on public.plan_places (plan_id, sort_order, created_at);

-- Cuándo cambió el lugar oficial (no la primera vez que se fija): etiqueta "Cambiado hace X".
alter table public.plans add column place_changed_at timestamptz;

-- ---------------------------------------------------------------------------
-- plan_key_info: pares etiqueta/valor fijados
-- ---------------------------------------------------------------------------
create table public.plan_key_info (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  icon text not null default 'pin' check (icon ~ '^[a-z0-9-]{1,32}$'),
  label text not null check (char_length(label) between 1 and 40),
  value text not null check (char_length(value) between 1 and 200),
  is_link boolean not null default false,
  sort_order int not null default 0,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index plan_key_info_plan_idx on public.plan_key_info (plan_id, sort_order, created_at);

-- ---------------------------------------------------------------------------
-- RLS: los ven los participantes; se escribe por RPC
-- ---------------------------------------------------------------------------
alter table public.plan_places enable row level security;
alter table public.plan_key_info enable row level security;

create policy "plan_places: los ven los del plan"
  on public.plan_places for select to authenticated
  using ((select public.is_plan_member(plan_id)));

create policy "plan_key_info: la ven los del plan"
  on public.plan_key_info for select to authenticated
  using ((select public.is_plan_member(plan_id)));

revoke all on public.plan_places, public.plan_key_info from anon, authenticated;
grant select on public.plan_places, public.plan_key_info to authenticated;

-- ---------------------------------------------------------------------------
-- Ayudante interno: fija el lugar oficial y registra el evento
-- ---------------------------------------------------------------------------
create or replace function public._set_official_place(p_place_id uuid, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_place public.plan_places%rowtype;
  v_prev public.plan_places%rowtype;
begin
  select * into v_place from public.plan_places where id = p_place_id for update;
  if v_place.is_official then
    return;
  end if;
  select * into v_prev from public.plan_places
   where plan_id = v_place.plan_id and is_official for update;

  update public.plan_places set is_official = false where plan_id = v_place.plan_id and is_official;
  update public.plan_places set is_official = true where id = p_place_id;
  if v_prev.id is not null then
    update public.plans set place_changed_at = now() where id = v_place.plan_id;
  end if;

  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (v_place.plan_id, p_actor, 'place_changed',
          jsonb_build_object('from', v_prev.name, 'to', v_place.name, 'place_id', v_place.id));
end;
$$;

revoke execute on function public._set_official_place(uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- RPC: añadir lugar. Cualquier participante propone; solo quien organiza
-- lo hace oficial (si el plan aún no tiene lugar, el primero de un
-- organizador pasa a oficial).
-- ---------------------------------------------------------------------------
create or replace function public.add_place(
  p_plan_id uuid,
  p_name text,
  p_address text default null,
  p_lat double precision default null,
  p_lng double precision default null,
  p_maps_url text default null,
  p_kind text default 'venue',
  p_notes text default null,
  p_make_official boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  v_status text;
  v_next_order int;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_plan_member(p_plan_id) then
    raise exception 'not_participant' using errcode = '42501';
  end if;
  select status into v_status from public.plans where id = p_plan_id;
  if v_status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;

  select coalesce(max(sort_order), 0) + 1 into v_next_order from public.plan_places where plan_id = p_plan_id;

  insert into public.plan_places (plan_id, name, address, lat, lng, maps_url, kind, notes, sort_order, created_by)
  values (
    p_plan_id,
    btrim(p_name),
    nullif(btrim(p_address), ''),
    p_lat, p_lng,
    nullif(btrim(p_maps_url), ''),
    coalesce(p_kind, 'venue'),
    nullif(btrim(p_notes), ''),
    v_next_order,
    v_uid
  )
  returning id into v_id;

  if p_make_official and public.is_plan_organizer(p_plan_id) then
    perform public._set_official_place(v_id, v_uid);
  else
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (p_plan_id, v_uid, 'place_added', jsonb_build_object('name', btrim(p_name), 'place_id', v_id));
  end if;

  return v_id;
end;
$$;

create or replace function public.set_official_place(p_place_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan uuid;
begin
  select plan_id into v_plan from public.plan_places where id = p_place_id;
  if v_plan is null or not public.is_plan_organizer(v_plan) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  perform public._set_official_place(p_place_id, (select auth.uid()));
end;
$$;

-- Borrar: quien organiza, o quien lo propuso si no es el oficial.
create or replace function public.delete_place(p_place_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_place public.plan_places%rowtype;
begin
  select * into v_place from public.plan_places where id = p_place_id;
  if v_place.id is null then
    raise exception 'not_found' using errcode = '42501';
  end if;
  if not (public.is_plan_organizer(v_place.plan_id)
          or (v_place.created_by = (select auth.uid()) and not v_place.is_official
              and public.is_plan_member(v_place.plan_id))) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  delete from public.plan_places where id = p_place_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- RPC: info clave (solo quien organiza)
-- ---------------------------------------------------------------------------
create or replace function public.add_key_info(
  p_plan_id uuid,
  p_label text,
  p_value text,
  p_icon text default 'pin',
  p_is_link boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  v_next_order int;
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  select coalesce(max(sort_order), 0) + 1 into v_next_order from public.plan_key_info where plan_id = p_plan_id;
  insert into public.plan_key_info (plan_id, icon, label, value, is_link, sort_order, created_by)
  values (p_plan_id, coalesce(nullif(p_icon, ''), 'pin'), btrim(p_label), btrim(p_value),
          coalesce(p_is_link, false), v_next_order, v_uid)
  returning id into v_id;
  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, 'key_info_changed',
          jsonb_build_object('action', 'added', 'label', btrim(p_label), 'value', btrim(p_value)));
  return v_id;
end;
$$;

create or replace function public.delete_key_info(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.plan_key_info%rowtype;
begin
  select * into v_row from public.plan_key_info where id = p_id;
  if v_row.id is null or not public.is_plan_organizer(v_row.plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  delete from public.plan_key_info where id = p_id;
  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (v_row.plan_id, (select auth.uid()), 'key_info_changed',
          jsonb_build_object('action', 'removed', 'label', v_row.label));
end;
$$;

revoke execute on function public.add_place(uuid, text, text, double precision, double precision, text, text, text, boolean) from public, anon;
revoke execute on function public.set_official_place(uuid) from public, anon;
revoke execute on function public.delete_place(uuid) from public, anon;
revoke execute on function public.add_key_info(uuid, text, text, text, boolean) from public, anon;
revoke execute on function public.delete_key_info(uuid) from public, anon;
grant execute on function public.add_place(uuid, text, text, double precision, double precision, text, text, text, boolean) to authenticated;
grant execute on function public.set_official_place(uuid) to authenticated;
grant execute on function public.delete_place(uuid) to authenticated;
grant execute on function public.add_key_info(uuid, text, text, text, boolean) to authenticated;
grant execute on function public.delete_key_info(uuid) to authenticated;
