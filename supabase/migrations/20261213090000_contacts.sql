-- Amigos: la agenda privada de cada uno.
-- 1) contacts: gente que he añadido a mis planes (con o sin cuenta), con su WhatsApp.
--    Se rellena sola al invitar; se puede editar, fusionar y borrar. Solo la ve su dueño.
-- 2) plan_participants.contact_id: a qué contacto mío corresponde cada invitado.
-- 3) Modo pruebas de WhatsApp en el perfil (no abrir chats salvo con números permitidos).

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$'),
  -- La persona con cuenta a la que corresponde (al aceptar la invitación o al fusionar).
  linked_user_id uuid references public.profiles (id) on delete set null,
  -- Persona con cuenta que he quitado de Amigos (sigue en los planes compartidos).
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, linked_user_id),
  check (linked_user_id is null or linked_user_id <> owner_id)
);

comment on table public.contacts is 'Agenda privada (Amigos). RLS: solo su dueño. Se escribe por RPC.';

create index contacts_owner_name_idx on public.contacts (owner_id, lower(name));

create trigger contacts_set_updated_at
  before update on public.contacts
  for each row execute function public.set_updated_at();

alter table public.contacts enable row level security;
create policy "contacts: solo su dueño" on public.contacts
  for select to authenticated using (owner_id = (select auth.uid()));
revoke all on public.contacts from anon, authenticated;
grant select on public.contacts to authenticated;

alter table public.plan_participants
  add column contact_id uuid references public.contacts (id) on delete set null;
create index plan_participants_contact_idx on public.plan_participants (contact_id);
comment on column public.plan_participants.contact_id is 'Contacto de quien lo invitó. Privado: sin permiso de lectura directo.';
-- Como guest_phone: sin permiso de lectura (los permisos de columna no la incluyen).

alter table public.profiles
  add column wa_test_mode boolean not null default false,
  add column wa_test_phones text[] not null default '{}'
    check (cardinality(wa_test_phones) <= 5);
comment on column public.profiles.wa_test_mode is 'Modo pruebas: los enlaces de WhatsApp solo se abren para wa_test_phones.';
-- Sin permisos de columna: se lee y escribe por RPC (los números son privados).

create or replace function public.get_wa_test()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('on', wa_test_mode, 'phones', to_jsonb(wa_test_phones))
    from public.profiles where id = (select auth.uid());
$$;

create or replace function public.set_wa_test(p_on boolean, p_phones text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text;
begin
  if (select auth.uid()) is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  foreach v_phone in array coalesce(p_phones, '{}') loop
    if v_phone !~ '^\+[1-9][0-9]{6,14}$' then
      raise exception 'invalid_phone' using errcode = '22023';
    end if;
  end loop;
  update public.profiles
     set wa_test_mode = coalesce(p_on, false),
         wa_test_phones = coalesce(p_phones, '{}')
   where id = (select auth.uid());
end;
$$;

revoke execute on function public.get_wa_test() from public, anon;
revoke execute on function public.set_wa_test(boolean, text[]) from public, anon;
grant execute on function public.get_wa_test() to authenticated;
grant execute on function public.set_wa_test(boolean, text[]) to authenticated;

-- ---------------------------------------------------------------------------
-- Busca (o crea) mi contacto para un invitado. Interno.
-- ---------------------------------------------------------------------------
create or replace function public._match_contact(p_owner uuid, p_name text, p_phone text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := left(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), 40);
  v_id uuid;
begin
  if p_owner is null or v_name = '' then
    return null;
  end if;
  -- 1) Mismo teléfono. 2) Mismo nombre (sin teléfono distinto). 3) Nuevo.
  if p_phone is not null then
    select id into v_id from public.contacts
     where owner_id = p_owner and phone = p_phone
     order by (lower(name) = lower(v_name)) desc, updated_at desc limit 1;
  end if;
  if v_id is null then
    select id into v_id from public.contacts
     where owner_id = p_owner and lower(name) = lower(v_name)
       and (p_phone is null or phone is null)
     order by (phone is not null) desc, updated_at desc limit 1;
  end if;
  if v_id is null then
    insert into public.contacts (owner_id, name, phone)
    values (p_owner, v_name, p_phone)
    returning id into v_id;
  else
    update public.contacts
       set phone = coalesce(phone, p_phone), hidden = false
     where id = v_id;
  end if;
  return v_id;
end;
$$;

revoke execute on function public._match_contact(uuid, text, text) from public, anon, authenticated;

-- Al invitar a alguien sin cuenta, queda en mis Amigos (y recupera su teléfono si lo tengo).
create or replace function public._contact_on_participant()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor uuid := (select auth.uid());
  v_phone text;
begin
  if tg_op = 'INSERT' then
    if new.user_id is null and new.guest_name is not null and new.contact_id is null
       and v_actor is not null
       and exists (select 1 from public.profiles where id = v_actor and not is_anonymous) then
      new.contact_id := public._match_contact(v_actor, new.guest_name, new.guest_phone);
      if new.guest_phone is null and new.contact_id is not null then
        select phone into v_phone from public.contacts where id = new.contact_id;
        new.guest_phone := v_phone;
      end if;
    end if;
  elsif tg_op = 'UPDATE' then
    -- El invitado abre su enlace y entra con su cuenta: enlazo el contacto.
    if old.user_id is null and new.user_id is not null and new.contact_id is not null then
      update public.contacts c
         set linked_user_id = new.user_id
       where c.id = new.contact_id
         and c.linked_user_id is null
         and c.owner_id <> new.user_id
         and not exists (select 1 from public.contacts o
                          where o.owner_id = c.owner_id and o.linked_user_id = new.user_id);
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public._contact_on_participant() from public, anon, authenticated;

create trigger plan_participants_contact
  before insert or update of user_id on public.plan_participants
  for each row execute function public._contact_on_participant();

-- ---------------------------------------------------------------------------
-- RPC
-- ---------------------------------------------------------------------------
create or replace function public._require_account()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'account_required' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

revoke execute on function public._require_account() from public, anon, authenticated;

-- ¿Comparto plan o cuadrilla con esta persona?
create or replace function public._knows_person(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.shares_plan_with(p_user_id)
      or exists (select 1 from public.crew_members mine
                   join public.crew_members theirs on theirs.crew_id = mine.crew_id
                  where mine.user_id = (select auth.uid()) and theirs.user_id = p_user_id);
$$;

revoke execute on function public._knows_person(uuid) from public, anon, authenticated;

-- Crear o editar un contacto. Con p_linked_user_id: la ficha de alguien con cuenta.
-- Los invitados aún sin responder de mis planes por venir se actualizan también.
create or replace function public.save_contact(
  p_id uuid,
  p_name text,
  p_phone text,
  p_linked_user_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_account();
  v_name text := left(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), 40);
  v_phone text := nullif(btrim(coalesce(p_phone, '')), '');
  v_id uuid := p_id;
begin
  if v_name = '' then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if v_phone is not null and v_phone !~ '^\+[1-9][0-9]{6,14}$' then
    raise exception 'invalid_phone' using errcode = '22023';
  end if;

  if v_id is null and p_linked_user_id is not null then
    if p_linked_user_id = v_uid or not public._knows_person(p_linked_user_id) then
      raise exception 'not_allowed' using errcode = '42501';
    end if;
    select id into v_id from public.contacts
     where owner_id = v_uid and linked_user_id = p_linked_user_id;
    if v_id is null then
      insert into public.contacts (owner_id, name, phone, linked_user_id)
      values (v_uid, v_name, v_phone, p_linked_user_id)
      returning id into v_id;
      return v_id;
    end if;
  end if;

  if v_id is null then
    insert into public.contacts (owner_id, name, phone)
    values (v_uid, v_name, v_phone)
    returning id into v_id;
    return v_id;
  end if;

  update public.contacts
     set name = v_name, phone = v_phone, hidden = false
   where id = v_id and owner_id = v_uid;
  if not found then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  update public.plan_participants pp
     set guest_name = v_name, guest_phone = v_phone
    from public.plans p
   where pp.contact_id = v_id
     and pp.user_id is null
     and p.id = pp.plan_id
     and p.status not in ('done', 'cancelled')
     and public.is_plan_organizer(p.id);

  return v_id;
end;
$$;

-- Fusionar: p_from desaparece y sus invitaciones pasan a p_into (contacto) o a la
-- ficha de una persona con cuenta (p_into_user). Se quedan los datos que falten.
create or replace function public.merge_contacts(
  p_from uuid,
  p_into uuid default null,
  p_into_user uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_account();
  v_from public.contacts;
  v_into public.contacts;
begin
  select * into v_from from public.contacts where id = p_from and owner_id = v_uid;
  if v_from.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;

  if p_into is null and p_into_user is not null then
    if p_into_user = v_uid or not public._knows_person(p_into_user) then
      raise exception 'not_allowed' using errcode = '42501';
    end if;
    select * into v_into from public.contacts where owner_id = v_uid and linked_user_id = p_into_user;
    if v_into.id is null then
      -- La persona con cuenta aún no tenía contacto: este pasa a ser el suyo.
      if v_from.linked_user_id is not null and v_from.linked_user_id <> p_into_user then
        raise exception 'different_people' using errcode = '22023';
      end if;
      update public.contacts set linked_user_id = p_into_user, hidden = false where id = v_from.id;
      return v_from.id;
    end if;
  else
    select * into v_into from public.contacts where id = p_into and owner_id = v_uid;
  end if;

  if v_into.id is null or v_into.id = v_from.id then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_from.linked_user_id is not null and v_into.linked_user_id is not null
     and v_from.linked_user_id <> v_into.linked_user_id then
    raise exception 'different_people' using errcode = '22023';
  end if;

  update public.plan_participants set contact_id = v_into.id where contact_id = v_from.id;
  delete from public.contacts where id = v_from.id;
  update public.contacts
     set phone = coalesce(v_into.phone, v_from.phone),
         linked_user_id = coalesce(v_into.linked_user_id, v_from.linked_user_id),
         hidden = false
   where id = v_into.id;

  -- Los invitados aún sin responder de mis planes por venir cogen el teléfono.
  update public.plan_participants pp
     set guest_phone = coalesce(pp.guest_phone, (select phone from public.contacts where id = v_into.id))
    from public.plans p
   where pp.contact_id = v_into.id and pp.user_id is null
     and p.id = pp.plan_id and p.status not in ('done', 'cancelled')
     and public.is_plan_organizer(p.id);

  return v_into.id;
end;
$$;

-- Quitar de Amigos. Los planes no cambian. Si tiene cuenta, se oculta.
create or replace function public.delete_contact(p_id uuid default null, p_user_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := public._require_account();
  v_linked uuid;
  v_name text;
begin
  if p_id is not null then
    select linked_user_id into v_linked from public.contacts where id = p_id and owner_id = v_uid;
    if not found then
      raise exception 'not_found' using errcode = 'P0002';
    end if;
    if v_linked is null then
      delete from public.contacts where id = p_id;
    else
      update public.contacts set hidden = true, phone = null where id = p_id;
    end if;
    return;
  end if;

  if p_user_id is null or p_user_id = v_uid or not public._knows_person(p_user_id) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  select display_name into v_name from public.profiles where id = p_user_id;
  insert into public.contacts (owner_id, name, linked_user_id, hidden)
  values (v_uid, coalesce(nullif(v_name, ''), 'Sin nombre'), p_user_id, true)
  on conflict (owner_id, linked_user_id) do update set hidden = true, phone = null;
end;
$$;

revoke execute on function public.save_contact(uuid, text, text, uuid) from public, anon;
revoke execute on function public.merge_contacts(uuid, uuid, uuid) from public, anon;
revoke execute on function public.delete_contact(uuid, uuid) from public, anon;
grant execute on function public.save_contact(uuid, text, text, uuid) to authenticated;
grant execute on function public.merge_contacts(uuid, uuid, uuid) to authenticated;
grant execute on function public.delete_contact(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Rellenar con los invitados que ya había en los planes que organizo.
-- ---------------------------------------------------------------------------
do $$
declare
  r record;
  v_contact uuid;
begin
  for r in
    select pp.id, pp.guest_name, pp.guest_phone, pp.user_id, org.user_id as owner_id
      from public.plan_participants pp
      join public.plan_participants org
        on org.plan_id = pp.plan_id and org.role = 'organizer' and org.user_id is not null
      join public.profiles op on op.id = org.user_id and not op.is_anonymous
     where pp.guest_name is not null and pp.contact_id is null
     order by pp.created_at
  loop
    v_contact := public._match_contact(r.owner_id, r.guest_name, r.guest_phone);
    update public.plan_participants set contact_id = v_contact where id = r.id;
    if r.user_id is not null and r.user_id <> r.owner_id then
      update public.contacts c set linked_user_id = r.user_id
       where c.id = v_contact and c.linked_user_id is null
         and not exists (select 1 from public.contacts o
                          where o.owner_id = r.owner_id and o.linked_user_id = r.user_id);
    end if;
  end loop;
end;
$$;
