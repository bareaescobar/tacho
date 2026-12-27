-- H20 · Family points (PLAN.md §6.16). Privado: cada uno solo ve y toca lo suyo.
-- partner_user_id queda preparado para compartir con la pareja más adelante (sin usar).
create table public.family_points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  partner_user_id uuid references public.profiles (id) on delete set null,
  delta int not null check (delta between -100 and 100 and delta <> 0),
  reason text not null check (char_length(btrim(reason)) between 1 and 120),
  plan_id uuid references public.plans (id) on delete set null,
  created_at timestamptz not null default now()
);
create index family_points_ledger_user on public.family_points_ledger (user_id, created_at desc);

alter table public.family_points_ledger enable row level security;

create policy "family_points: solo los míos (leer)" on public.family_points_ledger
  for select to authenticated using (user_id = (select auth.uid()));
create policy "family_points: solo los míos (apuntar)" on public.family_points_ledger
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and partner_user_id is null
    and (plan_id is null or public.is_plan_member(plan_id))
  );
create policy "family_points: solo los míos (borrar)" on public.family_points_ledger
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.family_points_ledger from anon, authenticated;
grant select, delete on public.family_points_ledger to authenticated;
grant insert (delta, reason, plan_id) on public.family_points_ledger to authenticated;
