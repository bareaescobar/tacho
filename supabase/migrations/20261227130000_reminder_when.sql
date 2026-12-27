-- I3 · Recordatorios a tu gusto: el día antes, 2 h antes o los dos.
alter table public.notification_prefs
  add column reminder_when text not null default 'both'
  check (reminder_when in ('both', 'day_before', 'two_hours'));

drop function public.set_notification_prefs(boolean, boolean, boolean, boolean, boolean);
create or replace function public.set_notification_prefs(
  p_invites boolean,
  p_drops boolean,
  p_changes boolean,
  p_reminders boolean,
  p_after_plan boolean default true,
  p_reminder_when text default 'both'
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
  if p_reminder_when not in ('both', 'day_before', 'two_hours') then
    raise exception 'invalid_reminder_when' using errcode = '22023';
  end if;
  insert into public.notification_prefs
    (user_id, invites, drops, changes, reminders, after_plan, reminder_when)
  values (v_uid, p_invites, p_drops, p_changes, p_reminders, p_after_plan, p_reminder_when)
  on conflict (user_id) do update
    set invites = excluded.invites, drops = excluded.drops, changes = excluded.changes,
        reminders = excluded.reminders, after_plan = excluded.after_plan,
        reminder_when = excluded.reminder_when, updated_at = now();
end;
$$;

revoke execute on function public.set_notification_prefs(boolean, boolean, boolean, boolean, boolean, text) from public, anon;
grant execute on function public.set_notification_prefs(boolean, boolean, boolean, boolean, boolean, text) to authenticated;
