-- H1 · Perfiles de usuario (PLAN.md §4, núcleo)
-- Un perfil por usuario de auth.users, creado por trigger al registrarse
-- (también para invitados anónimos).

-- ---------------------------------------------------------------------------
-- Utilidad: updated_at automático
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Tabla
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- Vacío hasta completar el onboarding.
  display_name text not null default ''
    check (char_length(display_name) <= 40),
  avatar_url text
    check (avatar_url is null or char_length(avatar_url) <= 500),
  -- Opcional, formato E.164 (+34600111222). Solo lo verá el organizador (H4).
  phone text
    check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$'),
  is_anonymous boolean not null default false,
  -- null = falta el onboarding (nombre).
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Perfil público mínimo de cada usuario. RLS: cada uno lee y edita el suyo.';
comment on column public.profiles.phone is 'E.164. Privado: solo el propio usuario (y, desde H4, el organizador de sus planes).';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

create policy "profiles: cada uno lee el suyo"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "profiles: cada uno edita el suyo"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Sin políticas de insert/delete: los crea el trigger y se borran en cascada.

-- Solo se pueden editar estas columnas (no id, is_anonymous ni fechas).
revoke insert, update, delete on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name, avatar_url, phone, onboarded_at) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Crear el perfil al registrarse
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  name text := coalesce(
    nullif(btrim(meta ->> 'full_name'), ''),
    nullif(btrim(meta ->> 'name'), ''),
    ''
  );
begin
  insert into public.profiles (id, display_name, avatar_url, is_anonymous)
  values (
    new.id,
    left(name, 40),
    nullif(left(meta ->> 'avatar_url', 500), ''),
    coalesce(new.is_anonymous, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Cuando un invitado anónimo se convierte en cuenta completa (email o Google).
create or replace function public.handle_user_upgraded()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.profiles
     set is_anonymous = coalesce(new.is_anonymous, false)
   where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_upgraded
  after update of is_anonymous on auth.users
  for each row
  when (old.is_anonymous is distinct from new.is_anonymous)
  execute function public.handle_user_upgraded();

revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.handle_user_upgraded() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Avatares: bucket público de lectura; cada uno escribe solo en su carpeta.
-- Ruta: <user_id>/<archivo>.webp
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 1048576, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "avatars: subir a mi carpeta"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "avatars: borrar de mi carpeta"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
