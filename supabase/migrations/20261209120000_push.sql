-- H6 · Notificaciones push (PLAN.md §4 y §6.14)
--
-- Flujo: los disparadores de la base de datos (y pg_cron para los
-- recordatorios) llaman con pg_net a /api/push/dispatch de la web, que
-- decide destinatarios y textos y envía con Web Push (VAPID).
-- La URL y el secreto compartido viven en Vault ('push_dispatch_url' y
-- 'push_dispatch_secret'); sin ellos no se envía nada.

create extension if not exists pg_net;
create extension if not exists pg_cron;

-- ---------------------------------------------------------------------------
-- Tablas
-- ---------------------------------------------------------------------------
create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://' and char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  user_agent text check (user_agent is null or char_length(user_agent) <= 300),
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

create table public.notification_prefs (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  invites boolean not null default true,
  drops boolean not null default true,
  changes boolean not null default true,
  reminders boolean not null default true,
  after_plan boolean not null default true,
  updated_at timestamptz not null default now()
);

-- Recordatorios ya enviados (para no repetirlos).
create table public.push_reminders_sent (
  plan_id uuid not null references public.plans (id) on delete cascade,
  kind text not null check (kind in ('24h','2h')),
  starts_at timestamptz not null,
  sent_at timestamptz not null default now(),
  primary key (plan_id, kind, starts_at)
);

alter table public.push_subscriptions enable row level security;
alter table public.notification_prefs enable row level security;
alter table public.push_reminders_sent enable row level security;

create policy "push_subscriptions: solo las mías"
  on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));

create policy "notification_prefs: solo las mías"
  on public.notification_prefs for select to authenticated
  using (user_id = (select auth.uid()));

-- push_reminders_sent: sin políticas (solo funciones del servidor).

revoke all on public.push_subscriptions, public.notification_prefs, public.push_reminders_sent
  from anon, authenticated;
grant select on public.push_subscriptions, public.notification_prefs to authenticated;

-- ---------------------------------------------------------------------------
-- RPC del usuario
-- ---------------------------------------------------------------------------
create or replace function public.save_push_subscription(
  p_endpoint text,
  p_p256dh text,
  p_auth text,
  p_user_agent text default null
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
  -- Un mismo navegador pasa al usuario que tenga la sesión abierta.
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (v_uid, p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth,
        user_agent = excluded.user_agent, created_at = now();
end;
$$;

create or replace function public.delete_push_subscription(p_endpoint text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_subscriptions
   where endpoint = p_endpoint and user_id = (select auth.uid());
$$;

create or replace function public.set_notification_prefs(
  p_invites boolean,
  p_drops boolean,
  p_changes boolean,
  p_reminders boolean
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
  insert into public.notification_prefs (user_id, invites, drops, changes, reminders)
  values (v_uid, p_invites, p_drops, p_changes, p_reminders)
  on conflict (user_id) do update
    set invites = excluded.invites, drops = excluded.drops, changes = excluded.changes,
        reminders = excluded.reminders, updated_at = now();
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
revoke execute on function public.delete_push_subscription(text) from public, anon;
revoke execute on function public.set_notification_prefs(boolean, boolean, boolean, boolean) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;
grant execute on function public.delete_push_subscription(text) to authenticated;
grant execute on function public.set_notification_prefs(boolean, boolean, boolean, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Para el servidor de envío: protegido por el secreto compartido de Vault.
-- ---------------------------------------------------------------------------
create or replace function public._push_secret_ok(p_secret text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(p_secret is not null and p_secret = (
    select decrypted_secret from vault.decrypted_secrets where name = 'push_dispatch_secret' limit 1
  ), false);
$$;

revoke execute on function public._push_secret_ok(text) from public, anon, authenticated;

-- Datos para decidir a quién avisar: plan, participantes, preferencias y suscripciones.
create or replace function public.push_dispatch_context(p_secret text, p_plan_id uuid)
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
  return (
    select jsonb_build_object(
      'plan', jsonb_build_object(
        'id', pl.id, 'title', pl.title, 'emoji', pl.emoji, 'status', pl.status,
        'starts_at', pl.starts_at, 'all_day', pl.all_day,
        'place', (select name from public.plan_places where plan_id = pl.id and is_official)
      ),
      'participants', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'user_id', pp.user_id,
                 'name', coalesce(nullif(pr.display_name, ''), pp.guest_name, 'Alguien'),
                 'rsvp', pp.rsvp,
                 'role', pp.role))
          from public.plan_participants pp
          left join public.profiles pr on pr.id = pp.user_id
         where pp.plan_id = pl.id and pp.user_id is not null), '[]'::jsonb),
      'prefs', coalesce((
        select jsonb_agg(to_jsonb(np) - 'updated_at')
          from public.notification_prefs np
         where np.user_id in (select user_id from public.plan_participants where plan_id = pl.id)
      ), '[]'::jsonb),
      'subscriptions', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'user_id', ps.user_id, 'endpoint', ps.endpoint,
                 'p256dh', ps.p256dh, 'auth', ps.auth))
          from public.push_subscriptions ps
         where ps.user_id in (select user_id from public.plan_participants where plan_id = pl.id)
      ), '[]'::jsonb)
    )
    from public.plans pl where pl.id = p_plan_id
  );
end;
$$;

-- Quita suscripciones que el servicio push da por muertas (404/410).
create or replace function public.push_forget_endpoints(p_secret text, p_endpoints text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public._push_secret_ok(p_secret) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.push_subscriptions where endpoint = any (p_endpoints);
end;
$$;

revoke execute on function public.push_dispatch_context(text, uuid) from public;
revoke execute on function public.push_forget_endpoints(text, text[]) from public;
grant execute on function public.push_dispatch_context(text, uuid) to anon, authenticated;
grant execute on function public.push_forget_endpoints(text, text[]) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Llamada a la web (asíncrona, con pg_net). Si no hay configuración, nada.
-- ---------------------------------------------------------------------------
create or replace function public._push_notify(p_body jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'push_dispatch_url' limit 1;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'push_dispatch_secret' limit 1;
  if v_url is null or v_secret is null then
    return;
  end if;
  perform net.http_post(
    url := v_url,
    body := p_body,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-tacho-push-secret', v_secret),
    timeout_milliseconds := 5000
  );
exception when others then
  -- Un aviso que no sale nunca debe romper lo que hace el usuario.
  raise warning '[push] %', sqlerrm;
end;
$$;

revoke execute on function public._push_notify(jsonb) from public, anon, authenticated;

-- Eventos del plan que avisan.
create or replace function public._push_on_plan_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.type in ('participant_dropped','place_changed','time_changed','date_fixed') then
    perform public._push_notify(jsonb_build_object(
      'type', new.type, 'plan_id', new.plan_id, 'actor_id', new.actor_id,
      'payload', coalesce(new.payload, '{}'::jsonb)));
  end if;
  return null;
end;
$$;

create trigger push_on_plan_event
  after insert on public.plan_events
  for each row execute function public._push_on_plan_event();

-- Invitación: alguien con cuenta añadido por otra persona.
create or replace function public._push_on_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
begin
  if new.user_id is not null and new.user_id is distinct from v_actor then
    perform public._push_notify(jsonb_build_object(
      'type', 'invite', 'plan_id', new.plan_id, 'actor_id', v_actor,
      'payload', jsonb_build_object('user_id', new.user_id)));
  end if;
  return null;
end;
$$;

create trigger push_on_participant
  after insert on public.plan_participants
  for each row execute function public._push_on_participant();

revoke execute on function public._push_on_plan_event() from public, anon, authenticated;
revoke execute on function public._push_on_participant() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Recordatorios (cada 15 min con pg_cron):
--   24 h antes (o la víspera a las 20:00 si es "todo el día"): los que van
--   y los que no han respondido;
--   2 h antes (solo con hora): los que van.
-- Solo si el plan se creó antes de ese momento, y una vez por fecha.
-- ---------------------------------------------------------------------------
create or replace function public.push_due_reminders()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_count int := 0;
begin
  for r in
    select p.id, p.starts_at, k.kind
      from public.plans p
     cross join (values ('24h'), ('2h')) as k(kind)
     where p.status in ('confirmed','proposed')
       and p.starts_at is not null
       and p.starts_at > now()
       and not (k.kind = '2h' and p.all_day)
       and now() >= p.starts_at - case
             when k.kind = '2h' then interval '2 hours'
             when p.all_day then interval '4 hours'
             else interval '24 hours' end
       and p.created_at <= p.starts_at - case
             when k.kind = '2h' then interval '2 hours'
             when p.all_day then interval '4 hours'
             else interval '24 hours' end
       and not exists (
         select 1 from public.push_reminders_sent s
          where s.plan_id = p.id and s.kind = k.kind and s.starts_at = p.starts_at)
  loop
    insert into public.push_reminders_sent (plan_id, kind, starts_at)
    values (r.id, r.kind, r.starts_at)
    on conflict do nothing;
    perform public._push_notify(jsonb_build_object(
      'type', 'reminder_' || r.kind, 'plan_id', r.id, 'actor_id', null, 'payload', '{}'::jsonb));
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke execute on function public.push_due_reminders() from public, anon, authenticated;

select cron.schedule('push-reminders', '*/15 * * * *', 'select public.push_due_reminders()');
