-- H17: frecuencia deseada ("Quiero ver a X cada 2 semanas"). Privado: solo su dueño.
create table public.person_goals (
  owner_id uuid not null references public.profiles (id) on delete cascade,
  person_id uuid not null references public.profiles (id) on delete cascade,
  every_days int not null check (every_days in (7, 14, 30, 60, 90)),
  created_at timestamptz not null default now(),
  primary key (owner_id, person_id),
  check (owner_id <> person_id)
);

alter table public.person_goals enable row level security;
create policy "person_goals: solo su dueño" on public.person_goals
  for select to authenticated using (owner_id = (select auth.uid()));
revoke all on public.person_goals from anon, authenticated;
grant select on public.person_goals to authenticated;

-- Poner o quitar (null) el objetivo. Solo con gente con la que compartes plan o cuadrilla.
create or replace function public.set_person_goal(p_person_id uuid, p_every_days int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'account_required' using errcode = '42501';
  end if;
  if p_every_days is null then
    delete from public.person_goals where owner_id = v_uid and person_id = p_person_id;
    return;
  end if;
  if p_person_id = v_uid or not public.shares_plan_with(p_person_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  if p_every_days not in (7, 14, 30, 60, 90) then
    raise exception 'invalid_goal' using errcode = '22023';
  end if;
  insert into public.person_goals (owner_id, person_id, every_days)
  values (v_uid, p_person_id, p_every_days)
  on conflict (owner_id, person_id) do update set every_days = excluded.every_days;
end;
$$;
revoke execute on function public.set_person_goal(uuid, int) from public, anon;
grant execute on function public.set_person_goal(uuid, int) to authenticated;
