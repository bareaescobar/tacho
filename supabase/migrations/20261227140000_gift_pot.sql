-- H19 · Bote para regalo colectivo y lista de deseos de cumpleaños.
-- La persona del cumple (honoree) no ve nada del bote: ni el regalo ni quién ha pagado.

create table public.gift_pots (
  plan_id uuid primary key references public.plans (id) on delete cascade,
  honoree_participant_id uuid references public.plan_participants (id) on delete set null,
  collector_participant_id uuid references public.plan_participants (id) on delete set null,
  gift text check (gift is null or char_length(gift) <= 200),
  per_person_cents int check (per_person_cents is null or per_person_cents between 0 and 10000000),
  updated_at timestamptz not null default now()
);

-- Quién ha puesto ya su parte. Se borra con el participante.
create table public.gift_pot_payments (
  participant_id uuid primary key references public.plan_participants (id) on delete cascade,
  plan_id uuid not null,
  paid_at timestamptz not null default now()
);
create index gift_pot_payments_plan on public.gift_pot_payments (plan_id);

-- Lista de deseos de cumpleaños (una por persona). La ven quienes comparten plan contigo.
create table public.wishlists (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) <= 1000),
  updated_at timestamptz not null default now()
);

alter table public.gift_pots enable row level security;
alter table public.gift_pot_payments enable row level security;
alter table public.wishlists enable row level security;

-- ¿Soy yo la persona del cumple de este plan?
create or replace function public._is_gift_honoree(p_plan_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.gift_pots g
      join public.plan_participants pp on pp.id = g.honoree_participant_id
     where g.plan_id = p_plan_id and pp.user_id = (select auth.uid())
  );
$$;
revoke execute on function public._is_gift_honoree(uuid) from public, anon;
grant execute on function public._is_gift_honoree(uuid) to authenticated;

create policy "gift_pots: los del plan menos el del cumple" on public.gift_pots
  for select to authenticated
  using (public.is_plan_member(plan_id) and not public._is_gift_honoree(plan_id));
create policy "gift_pot_payments: los del plan menos el del cumple" on public.gift_pot_payments
  for select to authenticated
  using (public.is_plan_member(plan_id) and not public._is_gift_honoree(plan_id));
create policy "wishlists: la mía y las de quien comparte plan conmigo" on public.wishlists
  for select to authenticated
  using (user_id = (select auth.uid()) or (select public.shares_plan_with(user_id)));

revoke all on public.gift_pots, public.gift_pot_payments, public.wishlists from anon, authenticated;
grant select on public.gift_pots, public.gift_pot_payments, public.wishlists to authenticated;

-- Ajustes del bote: cualquiera del plan menos el del cumple.
create or replace function public.set_gift_pot(
  p_plan_id uuid,
  p_honoree_participant_id uuid,
  p_collector_participant_id uuid,
  p_gift text,
  p_per_person_cents int
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_plan_member(p_plan_id) or public._is_gift_honoree(p_plan_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform public._assert_plan_open(p_plan_id);
  if exists (
    select 1 from unnest(array[p_honoree_participant_id, p_collector_participant_id]) as x(id)
     where x.id is not null
       and not exists (select 1 from public.plan_participants pp where pp.id = x.id and pp.plan_id = p_plan_id)
  ) then
    raise exception 'unknown_participant' using errcode = '22023';
  end if;
  -- No puedes poner de homenajeado a quien ya sabe del bote… salvo que no seas tú.
  if p_honoree_participant_id is not null and exists (
    select 1 from public.plan_participants pp
     where pp.id = p_honoree_participant_id and pp.user_id = (select auth.uid())
  ) then
    raise exception 'honoree_is_me' using errcode = '22023';
  end if;
  insert into public.gift_pots
    (plan_id, honoree_participant_id, collector_participant_id, gift, per_person_cents)
  values (p_plan_id, p_honoree_participant_id, p_collector_participant_id,
          nullif(btrim(p_gift), ''), p_per_person_cents)
  on conflict (plan_id) do update
    set honoree_participant_id = excluded.honoree_participant_id,
        collector_participant_id = excluded.collector_participant_id,
        gift = excluded.gift,
        per_person_cents = excluded.per_person_cents,
        updated_at = now();
  -- El del cumple no paga su propio regalo.
  delete from public.gift_pot_payments
   where plan_id = p_plan_id and participant_id = p_honoree_participant_id;
end;
$$;

-- Marcar que alguien ha puesto su parte (o quitarlo).
create or replace function public.set_gift_pot_paid(p_plan_id uuid, p_participant_id uuid, p_paid boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_plan_member(p_plan_id) or public._is_gift_honoree(p_plan_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.plan_participants where id = p_participant_id and plan_id = p_plan_id
  ) then
    raise exception 'unknown_participant' using errcode = '22023';
  end if;
  if exists (select 1 from public.gift_pots where plan_id = p_plan_id and honoree_participant_id = p_participant_id) then
    raise exception 'honoree_pays' using errcode = '22023';
  end if;
  if p_paid then
    insert into public.gift_pot_payments (participant_id, plan_id) values (p_participant_id, p_plan_id)
    on conflict (participant_id) do nothing;
  else
    delete from public.gift_pot_payments where participant_id = p_participant_id;
  end if;
end;
$$;

-- ¿Debo ocultar el bote? (para no enseñarle ni el formulario al del cumple)
create or replace function public.gift_pot_hidden_for_me(p_plan_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select public._is_gift_honoree(p_plan_id); $$;

-- Mi lista de deseos.
create or replace function public.save_wishlist(p_body text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_body text := btrim(coalesce(p_body, ''));
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if char_length(v_body) > 1000 then
    raise exception 'too_long' using errcode = '22023';
  end if;
  if v_body = '' then
    delete from public.wishlists where user_id = v_uid;
  else
    insert into public.wishlists (user_id, body) values (v_uid, v_body)
    on conflict (user_id) do update set body = excluded.body, updated_at = now();
  end if;
end;
$$;

revoke execute on function public.set_gift_pot(uuid, uuid, uuid, text, int) from public, anon;
revoke execute on function public.set_gift_pot_paid(uuid, uuid, boolean) from public, anon;
revoke execute on function public.gift_pot_hidden_for_me(uuid) from public, anon;
revoke execute on function public.save_wishlist(text) from public, anon;
grant execute on function public.set_gift_pot(uuid, uuid, uuid, text, int) to authenticated;
grant execute on function public.set_gift_pot_paid(uuid, uuid, boolean) to authenticated;
grant execute on function public.gift_pot_hidden_for_me(uuid) to authenticated;
grant execute on function public.save_wishlist(text) to authenticated;

-- El módulo se puede añadir al plan.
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
  if p_module_key not in ('bring_list','expenses','raffle','car_rides','secret_santa','gift_pot') then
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
