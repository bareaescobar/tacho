-- H18 · Amigo invisible (PLAN.md §6.11). Módulo de plan.
-- Entran los del plan con cuenta que no han dicho «No voy».
-- El sorteo lo hace la base de datos; cada uno solo ve su fila.

create table public.secret_santa (
  plan_id uuid primary key references public.plans (id) on delete cascade,
  budget_cents int check (budget_cents is null or budget_cents between 0 and 100000000),
  reveal_at timestamptz,
  drawn_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.secret_santa_exclusions (
  plan_id uuid not null references public.plans (id) on delete cascade,
  a_participant_id uuid not null references public.plan_participants (id) on delete cascade,
  b_participant_id uuid not null references public.plan_participants (id) on delete cascade,
  primary key (plan_id, a_participant_id, b_participant_id),
  check (a_participant_id < b_participant_id)
);

create table public.secret_santa_wishes (
  participant_id uuid primary key references public.plan_participants (id) on delete cascade,
  plan_id uuid not null references public.plans (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  wishlist text not null check (char_length(wishlist) <= 500),
  updated_at timestamptz not null default now()
);

create table public.secret_santa_assignments (
  plan_id uuid not null references public.plans (id) on delete cascade,
  giver_participant_id uuid not null references public.plan_participants (id) on delete cascade,
  receiver_participant_id uuid not null references public.plan_participants (id) on delete cascade,
  giver_user_id uuid not null references auth.users (id) on delete cascade,
  primary key (plan_id, giver_participant_id)
);
create index secret_santa_assignments_giver on public.secret_santa_assignments (giver_user_id);

alter table public.secret_santa enable row level security;
alter table public.secret_santa_exclusions enable row level security;
alter table public.secret_santa_wishes enable row level security;
alter table public.secret_santa_assignments enable row level security;

create policy "secret_santa: lo ven los del plan" on public.secret_santa
  for select to authenticated using (public.is_plan_member(plan_id));
create policy "secret_santa_exclusions: las ven los del plan" on public.secret_santa_exclusions
  for select to authenticated using (public.is_plan_member(plan_id));
-- Mi lista de deseos solo la leo yo; mi amigo invisible la ve por get_my_secret_santa.
create policy "secret_santa_wishes: solo la mía" on public.secret_santa_wishes
  for select to authenticated using (user_id = (select auth.uid()));
-- Ni el organizador ve el reparto: cada uno, solo su fila.
create policy "secret_santa_assignments: solo la mía" on public.secret_santa_assignments
  for select to authenticated using (giver_user_id = (select auth.uid()));

revoke all on public.secret_santa, public.secret_santa_exclusions,
  public.secret_santa_wishes, public.secret_santa_assignments from anon, authenticated;
grant select on public.secret_santa, public.secret_santa_exclusions,
  public.secret_santa_wishes, public.secret_santa_assignments to authenticated;

-- Quién entra en el sorteo.
create or replace function public._secret_santa_pool(p_plan_id uuid)
returns uuid[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(pp.id order by pp.created_at), '{}')
    from public.plan_participants pp
   where pp.plan_id = p_plan_id and pp.user_id is not null and pp.rsvp <> 'not_going';
$$;

-- Presupuesto y fecha de entrega (organizador).
create or replace function public.set_secret_santa(
  p_plan_id uuid, p_budget_cents int, p_reveal_at timestamptz
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  perform public._assert_plan_not_cancelled(p_plan_id);
  perform public._assert_module(p_plan_id, 'secret_santa');
  if p_budget_cents is not null and (p_budget_cents < 0 or p_budget_cents > 100000000) then
    raise exception 'invalid_budget' using errcode = '22023';
  end if;
  insert into public.secret_santa (plan_id, budget_cents, reveal_at)
  values (p_plan_id, p_budget_cents, p_reveal_at)
  on conflict (plan_id) do update
    set budget_cents = excluded.budget_cents, reveal_at = excluded.reveal_at;
end;
$$;

-- Parejas que no pueden tocarse (organizador, antes del sorteo).
create or replace function public.set_secret_santa_exclusions(p_plan_id uuid, p_pairs jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pair jsonb;
  v_a uuid;
  v_b uuid;
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  perform public._assert_plan_not_cancelled(p_plan_id);
  perform public._assert_module(p_plan_id, 'secret_santa');
  if exists (select 1 from public.secret_santa where plan_id = p_plan_id and drawn_at is not null) then
    raise exception 'already_drawn' using errcode = '22023';
  end if;
  if jsonb_typeof(p_pairs) <> 'array' or jsonb_array_length(p_pairs) > 50 then
    raise exception 'invalid_pairs' using errcode = '22023';
  end if;
  delete from public.secret_santa_exclusions where plan_id = p_plan_id;
  for v_pair in select * from jsonb_array_elements(p_pairs) loop
    v_a := least((v_pair->>0)::uuid, (v_pair->>1)::uuid);
    v_b := greatest((v_pair->>0)::uuid, (v_pair->>1)::uuid);
    if v_a = v_b or (select count(*) from public.plan_participants
                      where plan_id = p_plan_id and id in (v_a, v_b)) <> 2 then
      raise exception 'invalid_pairs' using errcode = '22023';
    end if;
    insert into public.secret_santa_exclusions (plan_id, a_participant_id, b_participant_id)
    values (p_plan_id, v_a, v_b) on conflict do nothing;
  end loop;
end;
$$;

-- Mi lista de deseos (cualquiera del sorteo).
create or replace function public.save_my_wishlist(p_plan_id uuid, p_wishlist text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_pid uuid;
  v_text text := btrim(coalesce(p_wishlist, ''));
begin
  perform public._assert_module(p_plan_id, 'secret_santa');
  select id into v_pid from public.plan_participants
   where plan_id = p_plan_id and user_id = v_uid;
  if v_pid is null then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if char_length(v_text) > 500 then
    raise exception 'too_long' using errcode = '22023';
  end if;
  if v_text = '' then
    delete from public.secret_santa_wishes where participant_id = v_pid;
  else
    insert into public.secret_santa_wishes (participant_id, plan_id, user_id, wishlist)
    values (v_pid, p_plan_id, v_uid, v_text)
    on conflict (participant_id) do update set wishlist = excluded.wishlist, updated_at = now();
  end if;
end;
$$;

-- El sorteo: permutación sin puntos fijos que respeta las exclusiones.
create or replace function public.draw_secret_santa(p_plan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_ids uuid[];
  v_perm uuid[];
  v_n int;
  v_ok boolean := false;
  v_try int := 0;
  i int;
  v_users uuid[];
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  perform public._assert_plan_not_cancelled(p_plan_id);
  perform public._assert_module(p_plan_id, 'secret_santa');
  insert into public.secret_santa (plan_id) values (p_plan_id) on conflict do nothing;
  perform 1 from public.secret_santa where plan_id = p_plan_id for update;
  if exists (select 1 from public.secret_santa where plan_id = p_plan_id and drawn_at is not null) then
    raise exception 'already_drawn' using errcode = '22023';
  end if;

  v_ids := public._secret_santa_pool(p_plan_id);
  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n < 3 then
    raise exception 'not_enough_people' using errcode = '22023';
  end if;

  while not v_ok and v_try < 3000 loop
    v_try := v_try + 1;
    select array_agg(x order by extensions.gen_random_bytes(8)) into v_perm from unnest(v_ids) x;
    v_ok := true;
    for i in 1 .. v_n loop
      if v_perm[i] = v_ids[i] or exists (
        select 1 from public.secret_santa_exclusions e
         where e.plan_id = p_plan_id
           and e.a_participant_id = least(v_ids[i], v_perm[i])
           and e.b_participant_id = greatest(v_ids[i], v_perm[i])
      ) then
        v_ok := false;
        exit;
      end if;
    end loop;
  end loop;
  if not v_ok then
    raise exception 'impossible_draw' using errcode = '22023';
  end if;

  insert into public.secret_santa_assignments
    (plan_id, giver_participant_id, receiver_participant_id, giver_user_id)
  select p_plan_id, v_ids[g.k], v_perm[g.k], pp.user_id
    from generate_series(1, v_n) as g(k)
    join public.plan_participants pp on pp.id = v_ids[g.k];
  update public.secret_santa set drawn_at = now() where plan_id = p_plan_id;
  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, 'secret_santa_drawn', jsonb_build_object('count', v_n));

  select array_agg(user_id) into v_users from public.plan_participants where id = any (v_ids);
  perform public._push_notify(jsonb_build_object(
    'type', 'santa_drawn',
    'user_ids', to_jsonb(v_users),
    'payload', jsonb_build_object(
      'santa_id', p_plan_id,
      'title', (select title from public.plans where id = p_plan_id))));
end;
$$;

-- Deshacer el sorteo (si entra alguien tarde). Nadie ve el reparto antiguo.
create or replace function public.undo_secret_santa(p_plan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  perform public._assert_plan_not_cancelled(p_plan_id);
  delete from public.secret_santa_assignments where plan_id = p_plan_id;
  update public.secret_santa set drawn_at = null where plan_id = p_plan_id;
end;
$$;

-- A quién le regalo yo, con su lista de deseos.
create or replace function public.get_my_secret_santa(p_plan_id uuid)
returns table (receiver_participant_id uuid, receiver_name text, wishlist text)
language sql
stable
security definer
set search_path = ''
as $$
  select a.receiver_participant_id,
         coalesce(nullif(pr.display_name, ''), pp.guest_name, 'Alguien'),
         w.wishlist
    from public.secret_santa_assignments a
    join public.plan_participants pp on pp.id = a.receiver_participant_id
    left join public.profiles pr on pr.id = pp.user_id
    left join public.secret_santa_wishes w on w.participant_id = a.receiver_participant_id
   where a.plan_id = p_plan_id and a.giver_user_id = (select auth.uid());
$$;

-- Catálogo de módulos.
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
  if p_module_key not in ('bring_list','expenses','raffle','car_rides','secret_santa') then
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

revoke execute on function public._secret_santa_pool(uuid) from public, anon, authenticated;
revoke execute on function public.set_secret_santa(uuid, int, timestamptz) from public, anon;
revoke execute on function public.set_secret_santa_exclusions(uuid, jsonb) from public, anon;
revoke execute on function public.save_my_wishlist(uuid, text) from public, anon;
revoke execute on function public.draw_secret_santa(uuid) from public, anon;
revoke execute on function public.undo_secret_santa(uuid) from public, anon;
revoke execute on function public.get_my_secret_santa(uuid) from public, anon;
grant execute on function public.set_secret_santa(uuid, int, timestamptz) to authenticated;
grant execute on function public.set_secret_santa_exclusions(uuid, jsonb) to authenticated;
grant execute on function public.save_my_wishlist(uuid, text) to authenticated;
grant execute on function public.draw_secret_santa(uuid) to authenticated;
grant execute on function public.undo_secret_santa(uuid) to authenticated;
grant execute on function public.get_my_secret_santa(uuid) to authenticated;
