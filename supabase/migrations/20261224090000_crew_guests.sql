-- Cuadrillas con gente de Amigos.
-- Al crear o editar una cuadrilla se eligen personas de tu agenda (contacts):
--  · con cuenta (linked_user_id) → entran como miembros;
--  · sin cuenta → quedan como «invitados de la cuadrilla» (crew_guests). Su
--    teléfono sigue en el contacto de quien lo añadió (privado): al crear un plan
--    con la cuadrilla, solo quien lo añadió lo invita con su WhatsApp.

create table public.crew_guests (
  id uuid primary key default gen_random_uuid(),
  crew_id uuid not null references public.crews (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  -- Contacto de quien lo añadió (sin permiso de lectura directo: privado).
  contact_id uuid references public.contacts (id) on delete set null,
  added_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (crew_id, contact_id)
);
create index crew_guests_crew_idx on public.crew_guests (crew_id);
comment on table public.crew_guests is 'Personas sin cuenta en una cuadrilla. RLS: las ven los miembros; el teléfono no está aquí.';

alter table public.crew_guests enable row level security;
create policy "crew_guests: los ven los de la cuadrilla" on public.crew_guests
  for select to authenticated using ((select public.is_crew_member(crew_id)));
revoke all on public.crew_guests from anon, authenticated;
grant select (id, crew_id, name, added_by, created_at) on public.crew_guests to authenticated;

-- Añadir personas de mi agenda a una cuadrilla de la que soy miembro.
create or replace function public.add_crew_people(p_crew_id uuid, p_contact_ids uuid[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_c public.contacts%rowtype;
  v_added integer := 0;
  v_n integer;
begin
  if v_uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'account_required' using errcode = '42501';
  end if;
  if not public.is_crew_member(p_crew_id) then
    raise exception 'not_crew_member' using errcode = '42501';
  end if;
  if cardinality(coalesce(p_contact_ids, '{}')) > 50 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  for v_c in
    select * from public.contacts
     where owner_id = v_uid and id = any (coalesce(p_contact_ids, '{}'))
  loop
    if v_c.linked_user_id is not null then
      insert into public.crew_members (crew_id, user_id, role)
      values (p_crew_id, v_c.linked_user_id, 'member')
      on conflict do nothing;
    elsif not exists (
      select 1 from public.crew_guests g
       where g.crew_id = p_crew_id and lower(g.name) = lower(v_c.name)
    ) then
      insert into public.crew_guests (crew_id, name, contact_id, added_by)
      values (p_crew_id, v_c.name, v_c.id, v_uid)
      on conflict do nothing;
    else
      continue;
    end if;
    get diagnostics v_n = row_count;
    v_added := v_added + v_n;
  end loop;
  if (select count(*) from public.crew_guests where crew_id = p_crew_id) > 60 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  return v_added;
end;
$$;

-- Quitar a un invitado de la cuadrilla: admin o quien lo añadió.
create or replace function public.remove_crew_guest(p_guest_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_g public.crew_guests%rowtype;
begin
  select * into v_g from public.crew_guests where id = p_guest_id;
  if not found then return; end if;
  if v_g.added_by is distinct from v_uid and not public.is_crew_admin(v_g.crew_id) then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  delete from public.crew_guests where id = p_guest_id;
end;
$$;

-- Invitados de mis cuadrillas, con el teléfono solo si los añadí yo.
create or replace function public.get_my_crew_guests()
returns table (id uuid, crew_id uuid, name text, phone text, added_by_me boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select g.id, g.crew_id, g.name,
         case when c.owner_id = (select auth.uid()) then c.phone end,
         g.added_by = (select auth.uid())
    from public.crew_guests g
    left join public.contacts c on c.id = g.contact_id
   where public.is_crew_member(g.crew_id)
   order by g.created_at;
$$;

revoke execute on function public.add_crew_people(uuid, uuid[]) from public, anon;
revoke execute on function public.remove_crew_guest(uuid) from public, anon;
revoke execute on function public.get_my_crew_guests() from public, anon;
grant execute on function public.add_crew_people(uuid, uuid[]) to authenticated;
grant execute on function public.remove_crew_guest(uuid) to authenticated;
grant execute on function public.get_my_crew_guests() to authenticated;
