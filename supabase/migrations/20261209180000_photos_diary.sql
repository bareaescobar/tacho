-- H8 · Fotos y diario básico (PLAN.md §6.12).
-- - plan_photos + bucket privado 'plan-photos' (ruta: <plan_id>/<user_id>/<archivo>).
-- - plan_reviews: valoración privada, solo la lee y escribe su dueño.
-- - Paso automático a 'ongoing' / 'done' (pg_cron) y aviso "¿Qué tal fue?".

-- ---------------------------------------------------------------------------
-- Fotos
-- ---------------------------------------------------------------------------
create table public.plan_photos (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  storage_path text not null unique,
  caption text check (caption is null or char_length(caption) <= 140),
  taken_at timestamptz,
  created_at timestamptz not null default now()
);
create index plan_photos_plan_idx on public.plan_photos (plan_id, created_at);
create index plan_photos_user_idx on public.plan_photos (user_id);

alter table public.plan_photos enable row level security;
create policy "plan_photos: miembros leen" on public.plan_photos
  for select to authenticated using (public.is_plan_member(plan_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plan-photos', 'plan-photos', false, 5242880, array['image/webp','image/jpeg'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- La primera carpeta es el plan; la segunda, quien sube.
create policy "plan-photos: miembros ven" on storage.objects
  for select to authenticated using (
    bucket_id = 'plan-photos'
    and exists (
      select 1 from public.plan_participants pp
       where pp.plan_id::text = (storage.foldername(name))[1]
         and pp.user_id = (select auth.uid()))
  );

create policy "plan-photos: miembros suben lo suyo" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'plan-photos'
    and (storage.foldername(name))[2] = (select auth.uid())::text
    and exists (
      select 1 from public.plan_participants pp
        join public.plans p on p.id = pp.plan_id
       where pp.plan_id::text = (storage.foldername(name))[1]
         and pp.user_id = (select auth.uid())
         and p.status <> 'cancelled')
  );

create policy "plan-photos: autor u organizador borran" on storage.objects
  for delete to authenticated using (
    bucket_id = 'plan-photos'
    and (
      (storage.foldername(name))[2] = (select auth.uid())::text
      or exists (
        select 1 from public.plan_participants pp
         where pp.plan_id::text = (storage.foldername(name))[1]
           and pp.user_id = (select auth.uid())
           and pp.role in ('organizer','co_organizer'))
    )
  );

-- Registra fotos ya subidas al bucket.
create or replace function public.add_plan_photos(p_plan_id uuid, p_paths text[])
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_status text;
  v_path text;
  v_count int := 0;
begin
  if not public.is_plan_member(p_plan_id) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  select status into v_status from public.plans where id = p_plan_id;
  if v_status = 'cancelled' then
    raise exception 'plan_closed' using errcode = 'P0001';
  end if;
  if coalesce(array_length(p_paths, 1), 0) not between 1 and 10 then
    raise exception 'invalid_count' using errcode = '22023';
  end if;
  if (select count(*) from public.plan_photos where plan_id = p_plan_id)
     + array_length(p_paths, 1) > 200 then
    raise exception 'too_many' using errcode = 'P0001';
  end if;

  foreach v_path in array p_paths loop
    if v_path not like p_plan_id::text || '/' || v_uid::text || '/%' then
      raise exception 'invalid_path' using errcode = '22023';
    end if;
    if not exists (
      select 1 from storage.objects where bucket_id = 'plan-photos' and name = v_path
    ) then
      raise exception 'missing_file' using errcode = 'P0002';
    end if;
    insert into public.plan_photos (plan_id, user_id, storage_path)
    values (p_plan_id, v_uid, v_path)
    on conflict (storage_path) do nothing;
    if found then v_count := v_count + 1; end if;
  end loop;

  if v_count > 0 then
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (p_plan_id, v_uid, 'photo_added', jsonb_build_object('count', v_count));
  end if;
  return v_count;
end;
$$;

-- Quita la fila y devuelve la ruta para borrar el archivo.
create or replace function public.delete_plan_photo(p_photo_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_photo public.plan_photos;
begin
  select * into v_photo from public.plan_photos where id = p_photo_id;
  if v_photo.id is null then
    raise exception 'not_found' using errcode = 'P0002';
  end if;
  if v_photo.user_id is distinct from (select auth.uid())
     and not public.is_plan_organizer(v_photo.plan_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  delete from public.plan_photos where id = p_photo_id;
  return v_photo.storage_path;
end;
$$;

-- ---------------------------------------------------------------------------
-- Diario privado
-- ---------------------------------------------------------------------------
create table public.plan_reviews (
  plan_id uuid not null references public.plans (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  tags text[] not null default '{}'
    check (tags <@ array['risas','buena_conversacion','desconecte','me_cargo','cansado']::text[]),
  note text check (note is null or char_length(note) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);
create index plan_reviews_user_idx on public.plan_reviews (user_id);

alter table public.plan_reviews enable row level security;
-- Solo su dueño. Ni el organizador la ve.
create policy "plan_reviews: solo el dueño lee" on public.plan_reviews
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.save_plan_review(
  p_plan_id uuid,
  p_rating int,
  p_tags text[],
  p_note text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_plan public.plans;
begin
  if not public.is_plan_member(p_plan_id) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  select * into v_plan from public.plans where id = p_plan_id;
  if v_plan.status = 'cancelled'
     or not (v_plan.status = 'done' or (v_plan.starts_at is not null and v_plan.starts_at <= now())) then
    raise exception 'not_finished' using errcode = 'P0001';
  end if;
  insert into public.plan_reviews (plan_id, user_id, rating, tags, note)
  values (p_plan_id, v_uid, p_rating, coalesce(p_tags, '{}'), nullif(btrim(p_note), ''))
  on conflict (plan_id, user_id) do update
    set rating = excluded.rating, tags = excluded.tags, note = excluded.note, updated_at = now();
end;
$$;

-- ---------------------------------------------------------------------------
-- Fin del plan
-- ---------------------------------------------------------------------------
-- Cuándo acaba: ends_at, o el final del día (Madrid) si es de día entero, o 4 h.
create or replace function public.plan_end_at(p_starts_at timestamptz, p_ends_at timestamptz, p_all_day boolean)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select case
    when p_starts_at is null then null
    when p_ends_at is not null then p_ends_at
    when p_all_day then
      ((p_starts_at at time zone 'Europe/Madrid')::date + 1)::timestamp at time zone 'Europe/Madrid'
    else p_starts_at + interval '4 hours'
  end;
$$;

-- Quien organiza puede darlo por terminado cuando ya ha empezado.
create or replace function public.finish_plan(p_plan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.plans;
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select * into v_plan from public.plans where id = p_plan_id for update;
  if v_plan.status in ('done','cancelled') then
    raise exception 'plan_closed' using errcode = 'P0001';
  end if;
  if v_plan.starts_at is null or v_plan.starts_at > now() then
    raise exception 'not_started' using errcode = 'P0001';
  end if;
  update public.plans set status = 'done', updated_at = now() where id = p_plan_id;
  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, (select auth.uid()), 'plan_done', '{}'::jsonb);
end;
$$;

-- Cron: en curso al empezar y terminado al acabar.
create or replace function public.advance_plan_statuses()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_count int := 0;
begin
  -- Si han movido la fecha al futuro, vuelve a confirmado.
  update public.plans set status = 'confirmed'
   where status = 'ongoing' and (starts_at is null or starts_at > now());

  update public.plans set status = 'ongoing'
   where status = 'confirmed' and starts_at <= now()
     and public.plan_end_at(starts_at, ends_at, all_day) > now();

  for r in
    update public.plans set status = 'done', updated_at = now()
     where status in ('draft','proposed','confirmed','ongoing')
       and starts_at is not null
       and public.plan_end_at(starts_at, ends_at, all_day) <= now()
    returning id
  loop
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (r.id, null, 'plan_done', '{}'::jsonb);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

revoke execute on function public.advance_plan_statuses() from public, anon, authenticated;
select cron.schedule('advance-plan-statuses', '*/10 * * * *', 'select public.advance_plan_statuses()');

-- "¿Qué tal fue?" también sale por push.
create or replace function public._push_on_plan_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.type in ('participant_dropped','place_changed','time_changed','date_fixed','plan_done') then
    perform public._push_notify(jsonb_build_object(
      'type', new.type, 'plan_id', new.plan_id, 'actor_id', new.actor_id,
      'payload', coalesce(new.payload, '{}'::jsonb)));
  end if;
  return null;
end;
$$;

revoke execute on function public.add_plan_photos(uuid, text[]) from public, anon;
revoke execute on function public.delete_plan_photo(uuid) from public, anon;
revoke execute on function public.save_plan_review(uuid, int, text[], text) from public, anon;
revoke execute on function public.finish_plan(uuid) from public, anon;
grant execute on function public.add_plan_photos(uuid, text[]) to authenticated;
grant execute on function public.delete_plan_photo(uuid) to authenticated;
grant execute on function public.save_plan_review(uuid, int, text[], text) to authenticated;
grant execute on function public.finish_plan(uuid) to authenticated;
