-- H15: coches (quién lleva a quién) e itinerario con varias paradas.

-- ---------------------------------------------------------------------------
-- Coches
-- ---------------------------------------------------------------------------
create table public.car_rides (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  driver_participant_id uuid not null references public.plan_participants (id) on delete cascade,
  seats int not null check (seats between 1 and 8),
  from_text text check (from_text is null or char_length(from_text) <= 80),
  departure_at timestamptz,
  created_at timestamptz not null default now(),
  unique (plan_id, driver_participant_id)
);
create index car_rides_plan_idx on public.car_rides (plan_id, created_at);

create table public.car_ride_passengers (
  ride_id uuid not null references public.car_rides (id) on delete cascade,
  participant_id uuid not null references public.plan_participants (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (ride_id, participant_id),
  -- Cada persona va en un solo coche por plan.
  unique (plan_id, participant_id)
);

alter table public.car_rides enable row level security;
alter table public.car_ride_passengers enable row level security;
create policy "car_rides: los ven los del plan" on public.car_rides
  for select to authenticated using ((select public.is_plan_member(plan_id)));
create policy "car_ride_passengers: los ven los del plan" on public.car_ride_passengers
  for select to authenticated using ((select public.is_plan_member(plan_id)));
revoke all on public.car_rides, public.car_ride_passengers from anon, authenticated;
grant select on public.car_rides, public.car_ride_passengers to authenticated;

-- Poner mi coche (o el de otro, si organizo).
create or replace function public.add_car_ride(
  p_plan_id uuid,
  p_seats int,
  p_from text default null,
  p_departure_at timestamptz default null,
  p_driver_participant_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_me uuid := public._my_participant_id(p_plan_id);
  v_driver uuid := coalesce(p_driver_participant_id, v_me);
  v_from text := nullif(btrim(regexp_replace(coalesce(p_from, ''), '\s+', ' ', 'g')), '');
  v_name text;
  v_id uuid;
begin
  if v_me is null then
    raise exception 'not_participant' using errcode = '42501';
  end if;
  if v_driver <> v_me and not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  perform public._assert_plan_open(p_plan_id);
  perform public._assert_module(p_plan_id, 'car_rides');
  if p_seats is null or p_seats not between 1 and 8 or char_length(coalesce(v_from, '')) > 80 then
    raise exception 'invalid_ride' using errcode = '22023';
  end if;
  select coalesce(nullif(pr.display_name, ''), pp.guest_name, 'Alguien') into v_name
    from public.plan_participants pp left join public.profiles pr on pr.id = pp.user_id
   where pp.id = v_driver and pp.plan_id = p_plan_id;
  if v_name is null then
    raise exception 'invalid_driver' using errcode = '22023';
  end if;
  if exists (select 1 from public.car_rides where plan_id = p_plan_id and driver_participant_id = v_driver) then
    raise exception 'already_driver' using errcode = '22023';
  end if;
  -- Quien conduce deja de ir de pasajero.
  delete from public.car_ride_passengers where plan_id = p_plan_id and participant_id = v_driver;

  insert into public.car_rides (plan_id, driver_participant_id, seats, from_text, departure_at)
  values (p_plan_id, v_driver, p_seats, v_from, p_departure_at)
  returning id into v_id;

  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, 'ride_added',
          jsonb_build_object('driver', v_name, 'seats', p_seats, 'from', v_from));
  return v_id;
end;
$$;

create or replace function public.delete_car_ride(p_ride_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ride public.car_rides%rowtype;
begin
  select * into v_ride from public.car_rides where id = p_ride_id;
  if v_ride.id is null
     or (v_ride.driver_participant_id is distinct from public._my_participant_id(v_ride.plan_id)
         and not public.is_plan_organizer(v_ride.plan_id)) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform public._assert_plan_open(v_ride.plan_id);
  delete from public.car_rides where id = p_ride_id;
end;
$$;

-- Subir a alguien (yo mismo, o cualquiera si conduzco u organizo). Cambia de coche si ya iba en otro.
create or replace function public.join_car_ride(p_ride_id uuid, p_participant_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ride public.car_rides%rowtype;
  v_me uuid;
  v_who uuid;
  v_taken int;
begin
  select * into v_ride from public.car_rides where id = p_ride_id for update;
  if v_ride.id is null then
    raise exception 'not_found' using errcode = '22023';
  end if;
  v_me := public._my_participant_id(v_ride.plan_id);
  if v_me is null then
    raise exception 'not_participant' using errcode = '42501';
  end if;
  v_who := coalesce(p_participant_id, v_me);
  if v_who <> v_me
     and v_ride.driver_participant_id <> v_me
     and not public.is_plan_organizer(v_ride.plan_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform public._assert_plan_open(v_ride.plan_id);
  if not exists (select 1 from public.plan_participants where id = v_who and plan_id = v_ride.plan_id)
     or v_who = v_ride.driver_participant_id
     or exists (select 1 from public.car_rides where plan_id = v_ride.plan_id and driver_participant_id = v_who) then
    raise exception 'invalid_passenger' using errcode = '22023';
  end if;
  if exists (select 1 from public.car_ride_passengers where ride_id = p_ride_id and participant_id = v_who) then
    return;
  end if;
  select count(*) into v_taken from public.car_ride_passengers where ride_id = p_ride_id;
  if v_taken >= v_ride.seats then
    raise exception 'ride_full' using errcode = '22023';
  end if;
  delete from public.car_ride_passengers where plan_id = v_ride.plan_id and participant_id = v_who;
  insert into public.car_ride_passengers (ride_id, participant_id, plan_id)
  values (p_ride_id, v_who, v_ride.plan_id);
end;
$$;

create or replace function public.leave_car_ride(p_ride_id uuid, p_participant_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ride public.car_rides%rowtype;
  v_me uuid;
  v_who uuid;
begin
  select * into v_ride from public.car_rides where id = p_ride_id;
  if v_ride.id is null then
    raise exception 'not_found' using errcode = '22023';
  end if;
  v_me := public._my_participant_id(v_ride.plan_id);
  v_who := coalesce(p_participant_id, v_me);
  if v_me is null
     or (v_who <> v_me and v_ride.driver_participant_id <> v_me
         and not public.is_plan_organizer(v_ride.plan_id)) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform public._assert_plan_open(v_ride.plan_id);
  delete from public.car_ride_passengers where ride_id = p_ride_id and participant_id = v_who;
end;
$$;

revoke execute on function public.add_car_ride(uuid, int, text, timestamptz, uuid) from public, anon;
revoke execute on function public.delete_car_ride(uuid) from public, anon;
revoke execute on function public.join_car_ride(uuid, uuid) from public, anon;
revoke execute on function public.leave_car_ride(uuid, uuid) from public, anon;
grant execute on function public.add_car_ride(uuid, int, text, timestamptz, uuid) to authenticated;
grant execute on function public.delete_car_ride(uuid) to authenticated;
grant execute on function public.join_car_ride(uuid, uuid) to authenticated;
grant execute on function public.leave_car_ride(uuid, uuid) to authenticated;

alter publication supabase_realtime add table public.car_rides, public.car_ride_passengers;

-- ---------------------------------------------------------------------------
-- Itinerario: paradas (plan_places.kind = 'stop') con hora y orden.
-- ---------------------------------------------------------------------------
alter table public.plan_places add column visit_at timestamptz;

-- Mover una parada arriba (-1) o abajo (+1) entre las paradas del plan.
create or replace function public.move_stop(p_place_id uuid, p_direction int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_place public.plan_places%rowtype;
  v_other public.plan_places%rowtype;
begin
  select * into v_place from public.plan_places where id = p_place_id;
  if v_place.id is null or not public.is_plan_organizer(v_place.plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  perform public._assert_plan_open(v_place.plan_id);
  if p_direction not in (-1, 1) then
    raise exception 'invalid_direction' using errcode = '22023';
  end if;
  -- Renumera las paradas para que el orden sea estricto.
  update public.plan_places pl set sort_order = o.rn
    from (select id, row_number() over (order by sort_order, created_at) * 10 as rn
            from public.plan_places where plan_id = v_place.plan_id and kind = 'stop') o
   where pl.id = o.id;
  select * into v_place from public.plan_places where id = p_place_id;
  if p_direction < 0 then
    select * into v_other from public.plan_places
     where plan_id = v_place.plan_id and kind = 'stop' and sort_order < v_place.sort_order
     order by sort_order desc limit 1;
  else
    select * into v_other from public.plan_places
     where plan_id = v_place.plan_id and kind = 'stop' and sort_order > v_place.sort_order
     order by sort_order limit 1;
  end if;
  if v_other.id is null then
    return;
  end if;
  update public.plan_places set sort_order = v_other.sort_order where id = v_place.id;
  update public.plan_places set sort_order = v_place.sort_order where id = v_other.id;
end;
$$;

-- Hora de una parada (quien organiza o quien la propuso).
create or replace function public.set_stop_time(p_place_id uuid, p_visit_at timestamptz)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_place public.plan_places%rowtype;
begin
  select * into v_place from public.plan_places where id = p_place_id;
  if v_place.id is null
     or not (public.is_plan_organizer(v_place.plan_id) or v_place.created_by = (select auth.uid())) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform public._assert_plan_open(v_place.plan_id);
  update public.plan_places set visit_at = p_visit_at where id = p_place_id;
end;
$$;

revoke execute on function public.move_stop(uuid, int) from public, anon;
revoke execute on function public.set_stop_time(uuid, timestamptz) from public, anon;
grant execute on function public.move_stop(uuid, int) to authenticated;
grant execute on function public.set_stop_time(uuid, timestamptz) to authenticated;
