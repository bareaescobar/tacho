-- H10 · Gastos (PLAN.md §4 y §6.9). Dinero en céntimos.
-- El reparto lo calcula el servidor (src/lib/expenses) y aquí se valida.

alter table public.plan_events drop constraint plan_events_type_check;
alter table public.plan_events add constraint plan_events_type_check check (type in (
  'plan_created','plan_updated','participant_joined','rsvp_changed','participant_dropped',
  'date_fixed','time_changed','place_changed','place_added','key_info_changed',
  'module_added','expense_added','expense_settled','raffle_done','secret_santa_drawn',
  'photo_added','plan_cancelled','plan_reactivated','plan_done',
  'poll_created','poll_closed','spot_opened','substitute_promoted','ride_added'
));

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  description text not null check (char_length(description) between 1 and 80),
  amount_cents int not null check (amount_cents > 0 and amount_cents <= 10000000),
  currency text not null default 'EUR' check (currency = 'EUR'),
  paid_by_participant_id uuid not null references public.plan_participants (id) on delete cascade,
  split_mode text not null check (split_mode in ('equal','amounts','shares')),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index expenses_plan_idx on public.expenses (plan_id, created_at);

create table public.expense_splits (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  participant_id uuid not null references public.plan_participants (id) on delete cascade,
  amount_cents int not null check (amount_cents > 0),
  primary key (expense_id, participant_id)
);
create index expense_splits_participant_idx on public.expense_splits (participant_id);

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  from_participant_id uuid not null references public.plan_participants (id) on delete cascade,
  to_participant_id uuid not null references public.plan_participants (id) on delete cascade,
  amount_cents int not null check (amount_cents > 0),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (from_participant_id <> to_participant_id)
);
create index settlements_plan_idx on public.settlements (plan_id);

alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.settlements enable row level security;

create policy "expenses: los ven los del plan" on public.expenses
  for select to authenticated using ((select public.is_plan_member(plan_id)));
create policy "expense_splits: los ven los del plan" on public.expense_splits
  for select to authenticated using (
    exists (select 1 from public.expenses e where e.id = expense_id and public.is_plan_member(e.plan_id)));
create policy "settlements: los ven los del plan" on public.settlements
  for select to authenticated using ((select public.is_plan_member(plan_id)));

revoke all on public.expenses, public.expense_splits, public.settlements from anon, authenticated;
grant select on public.expenses, public.expense_splits, public.settlements to authenticated;

-- Los gastos se apuntan también después del plan; solo un plan cancelado no admite.
create or replace function public._assert_plan_not_cancelled(p_plan_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.plans where id = p_plan_id and status = 'cancelled') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;
end;
$$;
revoke execute on function public._assert_plan_not_cancelled(uuid) from public, anon, authenticated;

create or replace function public._assert_module(p_plan_id uuid, p_key text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.plan_modules where plan_id = p_plan_id and module_key = p_key and enabled
  ) then
    raise exception 'module_not_installed' using errcode = '22023';
  end if;
end;
$$;
revoke execute on function public._assert_module(uuid, text) from public, anon, authenticated;

-- p_splits: [{"participant_id": "...", "amount_cents": 123}, ...]
create or replace function public.add_expense(
  p_plan_id uuid,
  p_description text,
  p_amount_cents int,
  p_paid_by uuid,
  p_split_mode text,
  p_splits jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
  v_sum int;
  v_bad int;
begin
  if not public.is_plan_member(p_plan_id) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform public._assert_plan_not_cancelled(p_plan_id);
  perform public._assert_module(p_plan_id, 'expenses');
  if (select count(*) from public.expenses where plan_id = p_plan_id) >= 300 then
    raise exception 'too_many_expenses' using errcode = '22023';
  end if;
  if not exists (select 1 from public.plan_participants where id = p_paid_by and plan_id = p_plan_id) then
    raise exception 'invalid_payer' using errcode = '22023';
  end if;
  if jsonb_typeof(p_splits) <> 'array' or jsonb_array_length(p_splits) = 0 then
    raise exception 'invalid_splits' using errcode = '22023';
  end if;

  select coalesce(sum((s->>'amount_cents')::int), 0),
         count(*) filter (where pp.id is null or (s->>'amount_cents')::int <= 0)
    into v_sum, v_bad
    from jsonb_array_elements(p_splits) s
    left join public.plan_participants pp
      on pp.id = (s->>'participant_id')::uuid and pp.plan_id = p_plan_id;
  if v_bad > 0 or v_sum <> p_amount_cents then
    raise exception 'invalid_splits' using errcode = '22023';
  end if;

  insert into public.expenses (plan_id, description, amount_cents, paid_by_participant_id, split_mode, created_by)
  values (p_plan_id, btrim(p_description), p_amount_cents, p_paid_by, p_split_mode, v_uid)
  returning id into v_id;

  insert into public.expense_splits (expense_id, participant_id, amount_cents)
  select v_id, (s->>'participant_id')::uuid, (s->>'amount_cents')::int
    from jsonb_array_elements(p_splits) s;

  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, 'expense_added',
          jsonb_build_object('description', btrim(p_description), 'amount_cents', p_amount_cents));
  return v_id;
end;
$$;

-- Quita un gasto: quien lo apuntó o quien organiza.
create or replace function public.delete_expense(p_expense_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_exp public.expenses;
begin
  select * into v_exp from public.expenses where id = p_expense_id;
  if v_exp.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_exp.created_by is distinct from (select auth.uid())
     and not public.is_plan_organizer(v_exp.plan_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform public._assert_plan_not_cancelled(v_exp.plan_id);
  delete from public.expenses where id = p_expense_id;
end;
$$;

-- "Ya me ha pagado": lo marca cualquiera de los dos o quien organiza.
create or replace function public.add_settlement(
  p_plan_id uuid,
  p_from uuid,
  p_to uuid,
  p_amount_cents int
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_me uuid := public._my_participant_id(p_plan_id);
begin
  if v_me is null then
    raise exception 'not_member' using errcode = '42501';
  end if;
  if v_me not in (p_from, p_to) and not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform public._assert_plan_not_cancelled(p_plan_id);
  if p_amount_cents is null or p_amount_cents <= 0 or p_from = p_to
     or (select count(*) from public.plan_participants
          where plan_id = p_plan_id and id in (p_from, p_to)) <> 2 then
    raise exception 'invalid_settlement' using errcode = '22023';
  end if;
  insert into public.settlements (plan_id, from_participant_id, to_participant_id, amount_cents, created_by)
  values (p_plan_id, p_from, p_to, p_amount_cents, v_uid);
  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, 'expense_settled', jsonb_build_object(
    'from', (select coalesce(nullif(pr.display_name, ''), pp.guest_name) from public.plan_participants pp
              left join public.profiles pr on pr.id = pp.user_id where pp.id = p_from),
    'to', (select coalesce(nullif(pr.display_name, ''), pp.guest_name) from public.plan_participants pp
            left join public.profiles pr on pr.id = pp.user_id where pp.id = p_to),
    'amount_cents', p_amount_cents));
end;
$$;

create or replace function public.delete_settlement(p_settlement_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.settlements;
begin
  select * into v_s from public.settlements where id = p_settlement_id;
  if v_s.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_s.created_by is distinct from (select auth.uid()) and not public.is_plan_organizer(v_s.plan_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  delete from public.settlements where id = p_settlement_id;
end;
$$;

-- Catálogo de módulos de la fase 2.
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
  if p_module_key not in ('bring_list','expenses','raffle','car_rides') then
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

alter publication supabase_realtime add table public.expenses, public.settlements;

revoke execute on function public.add_expense(uuid, text, int, uuid, text, jsonb) from public, anon;
revoke execute on function public.delete_expense(uuid) from public, anon;
revoke execute on function public.add_settlement(uuid, uuid, uuid, int) from public, anon;
revoke execute on function public.delete_settlement(uuid) from public, anon;
grant execute on function public.add_expense(uuid, text, int, uuid, text, jsonb) to authenticated;
grant execute on function public.delete_expense(uuid) to authenticated;
grant execute on function public.add_settlement(uuid, uuid, uuid, int) to authenticated;
grant execute on function public.delete_settlement(uuid) to authenticated;
