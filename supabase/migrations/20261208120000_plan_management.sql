-- H2+ · Editar, cancelar, reactivar y eliminar planes (solo organizadores).

alter table public.plan_events drop constraint plan_events_type_check;
alter table public.plan_events add constraint plan_events_type_check check (type in (
  'plan_created','plan_updated','participant_joined','rsvp_changed','participant_dropped',
  'date_fixed','time_changed','place_changed','place_added','key_info_changed',
  'module_added','expense_added','raffle_done','secret_santa_drawn',
  'photo_added','plan_cancelled','plan_reactivated','plan_done'
));

-- ---------------------------------------------------------------------------
-- Editar título y fecha. Registra date_fixed / time_changed / plan_updated.
-- Misma regla que dateChangeEvent() en src/lib/plans/manage.ts.
-- ---------------------------------------------------------------------------
create or replace function public.update_plan(
  p_plan_id uuid,
  p_title text,
  p_starts_at timestamptz default null,
  p_all_day boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_plan public.plans%rowtype;
  v_title text := btrim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g'));
  v_all_day boolean := coalesce(p_all_day, false) and p_starts_at is not null;
  v_status text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  if char_length(v_title) not between 1 and 80 then
    raise exception 'invalid_title' using errcode = '22023';
  end if;

  select * into v_plan from public.plans where id = p_plan_id for update;
  if v_plan.status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;

  v_status := case
    when p_starts_at is null and v_plan.status = 'confirmed' then 'draft'
    when p_starts_at is not null and v_plan.status = 'draft' then 'confirmed'
    else v_plan.status
  end;

  update public.plans
     set title = v_title,
         starts_at = p_starts_at,
         -- Si cambia el inicio, el fin deja de tener sentido.
         ends_at = case when p_starts_at is distinct from v_plan.starts_at then null else ends_at end,
         all_day = v_all_day,
         status = v_status
   where id = p_plan_id;

  if p_starts_at is distinct from v_plan.starts_at or v_all_day <> v_plan.all_day then
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (
      p_plan_id, v_uid,
      case when v_plan.starts_at is null and p_starts_at is not null then 'date_fixed' else 'time_changed' end,
      jsonb_build_object('from', v_plan.starts_at, 'to', p_starts_at,
                         'from_all_day', v_plan.all_day, 'to_all_day', v_all_day)
    );
  end if;

  if v_title <> v_plan.title then
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (p_plan_id, v_uid, 'plan_updated', jsonb_build_object('from', v_plan.title, 'to', v_title));
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Cancelar / reactivar
-- ---------------------------------------------------------------------------
create or replace function public.set_plan_cancelled(p_plan_id uuid, p_cancelled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_plan public.plans%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  select * into v_plan from public.plans where id = p_plan_id for update;

  if p_cancelled and v_plan.status not in ('cancelled','done') then
    update public.plans set status = 'cancelled' where id = p_plan_id;
    insert into public.plan_events (plan_id, actor_id, type) values (p_plan_id, v_uid, 'plan_cancelled');
  elsif not p_cancelled and v_plan.status = 'cancelled' then
    update public.plans
       set status = case when starts_at is null then 'draft' else 'confirmed' end
     where id = p_plan_id;
    insert into public.plan_events (plan_id, actor_id, type) values (p_plan_id, v_uid, 'plan_reactivated');
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Eliminar: solo quien lo creó. Borra todo en cascada.
-- ---------------------------------------------------------------------------
create or replace function public.delete_plan(p_plan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  delete from public.plans where id = p_plan_id and created_by = v_uid;
  if not found then
    raise exception 'not_creator' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.update_plan(uuid, text, timestamptz, boolean) from public, anon;
revoke execute on function public.set_plan_cancelled(uuid, boolean) from public, anon;
revoke execute on function public.delete_plan(uuid) from public, anon;
grant execute on function public.update_plan(uuid, text, timestamptz, boolean) to authenticated;
grant execute on function public.set_plan_cancelled(uuid, boolean) to authenticated;
grant execute on function public.delete_plan(uuid) to authenticated;
