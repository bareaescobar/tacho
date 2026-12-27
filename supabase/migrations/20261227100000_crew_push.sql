-- Avisos directos (no ligados a un plan): te meten en una cuadrilla.

-- Preferencias y suscripciones de unas personas concretas (solo send-push).
create or replace function public.push_users_context(p_secret text, p_user_ids uuid[])
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public._push_secret_ok(p_secret) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'prefs', coalesce((
      select jsonb_agg(to_jsonb(np) - 'updated_at')
        from public.notification_prefs np
       where np.user_id = any (p_user_ids)), '[]'::jsonb),
    'subscriptions', coalesce((
      select jsonb_agg(jsonb_build_object(
               'user_id', ps.user_id, 'endpoint', ps.endpoint,
               'p256dh', ps.p256dh, 'auth', ps.auth))
        from public.push_subscriptions ps
       where ps.user_id = any (p_user_ids)), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.push_users_context(text, uuid[]) from public;
grant execute on function public.push_users_context(text, uuid[]) to anon, authenticated;

-- Alguien te añade a una cuadrilla (no cuando entras tú por el enlace).
create or replace function public._push_on_crew_member()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if v_actor is null or new.user_id = v_actor then
    return null;
  end if;
  perform public._push_notify(jsonb_build_object(
    'type', 'crew_added',
    'user_ids', jsonb_build_array(new.user_id),
    'payload', (
      select jsonb_build_object(
               'crew_id', c.id, 'crew_name', c.name, 'crew_emoji', c.emoji,
               'actor_name', coalesce(nullif(pr.display_name, ''), 'Alguien'))
        from public.crews c
        left join public.profiles pr on pr.id = v_actor
       where c.id = new.crew_id)));
  return null;
end;
$$;

revoke execute on function public._push_on_crew_member() from public, anon, authenticated;

create trigger push_on_crew_member
  after insert on public.crew_members
  for each row execute function public._push_on_crew_member();
