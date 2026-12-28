-- Frases del plan y cápsula del tiempo se pueden añadir con el plan ya hecho.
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
  -- Frases y cápsula también cuando el plan ya pasó.
  if p_module_key in ('quotes', 'time_capsule') then
    perform public._assert_plan_not_cancelled(p_plan_id);
  else
    perform public._assert_plan_open(p_plan_id);
  end if;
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
