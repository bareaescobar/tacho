-- H8 · Preferencia "Después del plan" (aviso "¿Qué tal fue?").
drop function public.set_notification_prefs(boolean, boolean, boolean, boolean);

create or replace function public.set_notification_prefs(
  p_invites boolean,
  p_drops boolean,
  p_changes boolean,
  p_reminders boolean,
  p_after_plan boolean default true
)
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
  insert into public.notification_prefs (user_id, invites, drops, changes, reminders, after_plan)
  values (v_uid, p_invites, p_drops, p_changes, p_reminders, p_after_plan)
  on conflict (user_id) do update
    set invites = excluded.invites, drops = excluded.drops, changes = excluded.changes,
        reminders = excluded.reminders, after_plan = excluded.after_plan, updated_at = now();
end;
$$;

revoke execute on function public.set_notification_prefs(boolean, boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.set_notification_prefs(boolean, boolean, boolean, boolean, boolean) to authenticated;
