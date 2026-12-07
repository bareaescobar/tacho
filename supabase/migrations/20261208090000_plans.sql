-- H2 · Planes: núcleo (PLAN.md §3, §4 y §6.6)
-- plans, plan_participants y plan_events, con RLS. Crear un plan y
-- responder se hace con RPC SECURITY DEFINER para que sea atómico y
-- el historial (plan_events) no se pueda falsear desde el cliente.

-- ---------------------------------------------------------------------------
-- Utilidad: token aleatorio para enlaces (base64url, 16 caracteres)
-- ---------------------------------------------------------------------------
create or replace function public.random_token()
returns text
language sql
volatile
set search_path = ''
as $$
  select translate(rtrim(encode(extensions.gen_random_bytes(12), 'base64'), '='), '+/', '-_');
$$;

-- ---------------------------------------------------------------------------
-- plans
-- ---------------------------------------------------------------------------
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  emoji text check (emoji is null or char_length(emoji) <= 16),
  description text check (description is null or char_length(description) <= 2000),
  template_key text not null default 'quick'
    check (template_key in ('quick','dinner','bbq','birthday','trip','sport','party','secret_santa','custom')),
  status text not null default 'draft'
    check (status in ('draft','proposed','confirmed','ongoing','done','cancelled')),
  -- null mientras no hay fecha (o se vota, H5).
  starts_at timestamptz,
  ends_at timestamptz,
  all_day boolean not null default false,
  -- Cuadrillas en H12 (la FK se añade entonces).
  crew_id uuid,
  created_by uuid references public.profiles (id) on delete set null,
  whatsapp_group_url text
    check (whatsapp_group_url is null or whatsapp_group_url ~ '^https://chat\.whatsapp\.com/[A-Za-z0-9]+$'),
  cover_photo_path text,
  share_token text not null unique default public.random_token(),
  max_participants int check (max_participants is null or max_participants between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or (starts_at is not null and ends_at >= starts_at))
);

comment on table public.plans is 'Plan: la unidad central. Lo ven sus participantes; se crea con create_plan().';

create index plans_starts_at_idx on public.plans (starts_at);

create trigger plans_set_updated_at
  before update on public.plans
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- plan_participants
-- ---------------------------------------------------------------------------
create table public.plan_participants (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  -- null = invitado pendiente (solo nombre y teléfono hasta que abre su enlace, H4).
  user_id uuid references public.profiles (id) on delete set null,
  guest_name text check (guest_name is null or char_length(guest_name) between 1 and 40),
  guest_phone text check (guest_phone is null or guest_phone ~ '^\+[1-9][0-9]{6,14}$'),
  invite_token text not null unique default public.random_token(),
  role text not null default 'guest' check (role in ('organizer','co_organizer','guest')),
  rsvp text not null default 'pending'
    check (rsvp in ('pending','going','partial','maybe','not_going')),
  rsvp_note text check (rsvp_note is null or char_length(rsvp_note) <= 140),
  responded_at timestamptz,
  is_substitute boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (user_id is not null or guest_name is not null),
  unique (plan_id, user_id)
);

comment on column public.plan_participants.guest_phone is 'Privado: solo el organizador (columna sin permiso de lectura; se servirá por RPC en H4).';
comment on column public.plan_participants.invite_token is 'Enlace personal de respuesta. Sin permiso de lectura directo.';

create index plan_participants_user_idx on public.plan_participants (user_id);

create trigger plan_participants_set_updated_at
  before update on public.plan_participants
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- plan_events: historial y fuente de avisos
-- ---------------------------------------------------------------------------
create table public.plan_events (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  type text not null check (type in (
    'plan_created','participant_joined','rsvp_changed','participant_dropped',
    'date_fixed','time_changed','place_changed','place_added','key_info_changed',
    'module_added','expense_added','raffle_done','secret_santa_drawn',
    'photo_added','plan_cancelled','plan_done'
  )),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index plan_events_plan_idx on public.plan_events (plan_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Ayudantes para RLS (SECURITY DEFINER para evitar recursión de políticas)
-- ---------------------------------------------------------------------------
create or replace function public.is_plan_member(p_plan_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.plan_participants
     where plan_id = p_plan_id and user_id = (select auth.uid())
  );
$$;

create or replace function public.is_plan_organizer(p_plan_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.plan_participants
     where plan_id = p_plan_id and user_id = (select auth.uid())
       and role in ('organizer','co_organizer')
  );
$$;

-- ¿Comparto algún plan con este usuario?
create or replace function public.shares_plan_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.plan_participants mine
      join public.plan_participants theirs on theirs.plan_id = mine.plan_id
     where mine.user_id = (select auth.uid())
       and theirs.user_id = p_user_id
  );
$$;

revoke execute on function public.is_plan_member(uuid) from public, anon;
revoke execute on function public.is_plan_organizer(uuid) from public, anon;
revoke execute on function public.shares_plan_with(uuid) from public, anon;
grant execute on function public.is_plan_member(uuid) to authenticated;
grant execute on function public.is_plan_organizer(uuid) to authenticated;
grant execute on function public.shares_plan_with(uuid) to authenticated;
revoke execute on function public.random_token() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.plans enable row level security;
alter table public.plan_participants enable row level security;
alter table public.plan_events enable row level security;

create policy "plans: lo ven sus participantes"
  on public.plans for select
  to authenticated
  using ((select public.is_plan_member(id)));

create policy "plan_participants: los ven los del plan"
  on public.plan_participants for select
  to authenticated
  using ((select public.is_plan_member(plan_id)));

create policy "plan_events: los ven los del plan"
  on public.plan_events for select
  to authenticated
  using ((select public.is_plan_member(plan_id)));

-- Escrituras solo por RPC (create_plan, respond_to_plan; más en hitos siguientes).
revoke all on public.plans, public.plan_participants, public.plan_events from anon, authenticated;
grant select on public.plans, public.plan_events to authenticated;
grant select (id, plan_id, user_id, guest_name, role, rsvp, rsvp_note, responded_at,
              is_substitute, created_at, updated_at)
  on public.plan_participants to authenticated;

-- ---------------------------------------------------------------------------
-- Perfiles: se ven los de quienes comparten plan contigo, sin el teléfono
-- ---------------------------------------------------------------------------
create policy "profiles: los ven quienes comparten plan"
  on public.profiles for select
  to authenticated
  using ((select public.shares_plan_with(id)));

revoke select on public.profiles from authenticated;
grant select (id, display_name, avatar_url, is_anonymous, onboarded_at, created_at, updated_at)
  on public.profiles to authenticated;

-- Mi perfil completo (con teléfono).
create or replace function public.get_my_profile()
returns setof public.profiles
language sql
stable
security definer
set search_path = ''
as $$
  select * from public.profiles where id = (select auth.uid());
$$;

revoke execute on function public.get_my_profile() from public, anon;
grant execute on function public.get_my_profile() to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: crear plan (organizador + invitados + evento, en una transacción)
-- ---------------------------------------------------------------------------
create or replace function public.create_plan(
  p_title text,
  p_emoji text default null,
  p_template_key text default 'quick',
  p_starts_at timestamptz default null,
  p_all_day boolean default false,
  p_guest_names text[] default '{}',
  p_member_ids uuid[] default '{}'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_plan_id uuid;
  v_name text;
  v_member uuid;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'anonymous_cannot_create' using errcode = '42501';
  end if;
  if coalesce(array_length(p_guest_names, 1), 0) + coalesce(array_length(p_member_ids, 1), 0) > 50 then
    raise exception 'too_many_guests' using errcode = '22023';
  end if;

  insert into public.plans (title, emoji, template_key, status, starts_at, all_day, created_by)
  values (
    btrim(p_title),
    nullif(btrim(p_emoji), ''),
    coalesce(p_template_key, 'quick'),
    case when p_starts_at is null then 'draft' else 'confirmed' end,
    p_starts_at,
    coalesce(p_all_day, false) and p_starts_at is not null,
    v_uid
  )
  returning id into v_plan_id;

  insert into public.plan_participants (plan_id, user_id, role, rsvp, responded_at)
  values (v_plan_id, v_uid, 'organizer', 'going', now());

  -- Personas con cuenta: solo si ya compartes algún plan con ellas.
  foreach v_member in array coalesce(p_member_ids, '{}') loop
    if v_member <> v_uid and public.shares_plan_with(v_member) then
      insert into public.plan_participants (plan_id, user_id)
      values (v_plan_id, v_member)
      on conflict (plan_id, user_id) do nothing;
    end if;
  end loop;

  -- Invitados por nombre (pendientes de vincular en H4).
  foreach v_name in array coalesce(p_guest_names, '{}') loop
    v_name := btrim(regexp_replace(v_name, '\s+', ' ', 'g'));
    if v_name <> '' then
      insert into public.plan_participants (plan_id, guest_name) values (v_plan_id, left(v_name, 40));
    end if;
  end loop;

  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (v_plan_id, v_uid, 'plan_created', jsonb_build_object('title', btrim(p_title)));

  return v_plan_id;
end;
$$;

revoke execute on function public.create_plan(text, text, text, timestamptz, boolean, text[], uuid[]) from public, anon;
grant execute on function public.create_plan(text, text, text, timestamptz, boolean, text[], uuid[]) to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: responder a un plan. Registra rsvp_changed o participant_dropped
-- (caída: de going/partial a not_going/maybe con el plan confirmado;
-- misma regla que isDrop() en src/lib/plans/status.ts).
-- Devuelve el tipo de evento registrado, o null si no cambió nada.
-- ---------------------------------------------------------------------------
create or replace function public.respond_to_plan(
  p_plan_id uuid,
  p_rsvp text,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_part public.plan_participants%rowtype;
  v_status text;
  v_note text := nullif(btrim(p_note), '');
  v_event text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_rsvp not in ('going','partial','maybe','not_going') then
    raise exception 'invalid_rsvp' using errcode = '22023';
  end if;
  if v_note is not null and char_length(v_note) > 140 then
    raise exception 'note_too_long' using errcode = '22023';
  end if;

  select status into v_status from public.plans where id = p_plan_id;
  select * into v_part from public.plan_participants
   where plan_id = p_plan_id and user_id = v_uid
   for update;
  if v_status is null or v_part.id is null then
    raise exception 'not_participant' using errcode = '42501';
  end if;
  if v_status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;

  if v_part.rsvp = p_rsvp and v_part.rsvp_note is not distinct from v_note then
    return null;
  end if;

  update public.plan_participants
     set rsvp = p_rsvp, rsvp_note = v_note, responded_at = now()
   where id = v_part.id;

  v_event := case
    when v_status = 'confirmed'
      and v_part.rsvp in ('going','partial')
      and p_rsvp in ('not_going','maybe')
    then 'participant_dropped'
    else 'rsvp_changed'
  end;

  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, v_event,
          jsonb_build_object('from', v_part.rsvp, 'to', p_rsvp, 'note', v_note));

  return v_event;
end;
$$;

revoke execute on function public.respond_to_plan(uuid, text, text) from public, anon;
grant execute on function public.respond_to_plan(uuid, text, text) to authenticated;
