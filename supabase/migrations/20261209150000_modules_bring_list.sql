-- H7 · Módulos y "Quién trae qué" (PLAN.md §4, §5 y §6.8)

-- ---------------------------------------------------------------------------
-- Módulos instalados en cada plan
-- ---------------------------------------------------------------------------
create table public.plan_modules (
  plan_id uuid not null references public.plans (id) on delete cascade,
  module_key text not null check (module_key ~ '^[a-z_]{2,32}$'),
  config jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (plan_id, module_key)
);

-- ---------------------------------------------------------------------------
-- Quién trae qué
-- ---------------------------------------------------------------------------
create table public.bring_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  quantity text check (quantity is null or char_length(quantity) <= 40),
  category text not null default 'otros'
    check (category in ('bebida','comida','hielo','utensilios','otros')),
  assigned_participant_id uuid references public.plan_participants (id) on delete set null,
  is_done boolean not null default false,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index bring_items_plan_idx on public.bring_items (plan_id, created_at);

alter table public.plan_modules enable row level security;
alter table public.bring_items enable row level security;

create policy "plan_modules: los ven los del plan"
  on public.plan_modules for select to authenticated
  using ((select public.is_plan_member(plan_id)));

create policy "bring_items: los ven los del plan"
  on public.bring_items for select to authenticated
  using ((select public.is_plan_member(plan_id)));

revoke all on public.plan_modules, public.bring_items from anon, authenticated;
grant select on public.plan_modules, public.bring_items to authenticated;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public._my_participant_id(p_plan_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select id from public.plan_participants
   where plan_id = p_plan_id and user_id = (select auth.uid());
$$;

revoke execute on function public._my_participant_id(uuid) from public, anon, authenticated;

create or replace function public._assert_plan_open(p_plan_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.plans where id = p_plan_id and status in ('cancelled','done')) then
    raise exception 'plan_closed' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public._assert_plan_open(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Instalar / quitar módulos (quien organiza)
-- ---------------------------------------------------------------------------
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
  perform public._assert_plan_open(p_plan_id);
  -- Módulos disponibles hoy (se amplía con cada hito).
  if p_module_key not in ('bring_list') then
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

-- Quitar un módulo lo oculta; los datos se conservan por si se vuelve a añadir.
create or replace function public.remove_module(p_plan_id uuid, p_module_key text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  update public.plan_modules set enabled = false
   where plan_id = p_plan_id and module_key = p_module_key;
end;
$$;

-- ---------------------------------------------------------------------------
-- Quién trae qué: cualquier participante añade, coge y marca.
-- ---------------------------------------------------------------------------
create or replace function public.add_bring_items(p_plan_id uuid, p_items jsonb)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_item jsonb;
  v_name text;
  v_qty text;
  v_count int := 0;
begin
  if public._my_participant_id(p_plan_id) is null then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform public._assert_plan_open(p_plan_id);
  if not exists (select 1 from public.plan_modules
                  where plan_id = p_plan_id and module_key = 'bring_list' and enabled) then
    raise exception 'module_not_installed' using errcode = '22023';
  end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) not between 1 and 30 then
    raise exception 'invalid_items' using errcode = '22023';
  end if;
  if (select count(*) from public.bring_items where plan_id = p_plan_id) + jsonb_array_length(p_items) > 100 then
    raise exception 'too_many_items' using errcode = '22023';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_name := nullif(btrim(regexp_replace(coalesce(v_item ->> 'name', ''), '\s+', ' ', 'g')), '');
    v_qty := nullif(btrim(coalesce(v_item ->> 'quantity', '')), '');
    if v_name is null or char_length(v_name) > 80 or char_length(coalesce(v_qty, '')) > 40 then
      raise exception 'invalid_items' using errcode = '22023';
    end if;
    -- Sin duplicados por nombre.
    if not exists (select 1 from public.bring_items
                    where plan_id = p_plan_id and lower(name) = lower(v_name)) then
      insert into public.bring_items (plan_id, name, quantity, category, created_by)
      values (p_plan_id, v_name, v_qty,
              case when v_item ->> 'category' in ('bebida','comida','hielo','utensilios','otros')
                   then v_item ->> 'category' else 'otros' end,
              v_uid);
      v_count := v_count + 1;
    end if;
  end loop;
  return v_count;
end;
$$;

-- "Lo llevo yo" (p_take = true) o soltarlo (false).
create or replace function public.take_bring_item(p_item_id uuid, p_take boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.bring_items%rowtype;
  v_me uuid;
begin
  select * into v_item from public.bring_items where id = p_item_id for update;
  if v_item.id is null then
    raise exception 'invalid_item' using errcode = '22023';
  end if;
  v_me := public._my_participant_id(v_item.plan_id);
  if v_me is null then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform public._assert_plan_open(v_item.plan_id);

  if p_take then
    if v_item.assigned_participant_id is not null and v_item.assigned_participant_id <> v_me then
      raise exception 'already_taken' using errcode = '23505';
    end if;
    update public.bring_items set assigned_participant_id = v_me where id = p_item_id;
  else
    if v_item.assigned_participant_id = v_me or public.is_plan_organizer(v_item.plan_id) then
      update public.bring_items set assigned_participant_id = null, is_done = false where id = p_item_id;
    else
      raise exception 'not_yours' using errcode = '42501';
    end if;
  end if;
end;
$$;

-- "Ya lo tengo ✅": quien lo lleva o quien organiza.
create or replace function public.set_bring_item_done(p_item_id uuid, p_done boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.bring_items%rowtype;
begin
  select * into v_item from public.bring_items where id = p_item_id;
  if v_item.id is null then
    raise exception 'invalid_item' using errcode = '22023';
  end if;
  if v_item.assigned_participant_id is distinct from public._my_participant_id(v_item.plan_id)
     and not public.is_plan_organizer(v_item.plan_id) then
    raise exception 'not_yours' using errcode = '42501';
  end if;
  update public.bring_items set is_done = p_done where id = p_item_id;
end;
$$;

-- Borrar: quien lo añadió (si nadie lo ha cogido) o quien organiza.
create or replace function public.delete_bring_item(p_item_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.bring_items%rowtype;
begin
  select * into v_item from public.bring_items where id = p_item_id;
  if v_item.id is null then
    return;
  end if;
  if not public.is_plan_organizer(v_item.plan_id)
     and not (v_item.created_by = (select auth.uid()) and v_item.assigned_participant_id is null) then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  delete from public.bring_items where id = p_item_id;
end;
$$;

revoke execute on function public.add_module(uuid, text) from public, anon;
revoke execute on function public.remove_module(uuid, text) from public, anon;
revoke execute on function public.add_bring_items(uuid, jsonb) from public, anon;
revoke execute on function public.take_bring_item(uuid, boolean) from public, anon;
revoke execute on function public.set_bring_item_done(uuid, boolean) from public, anon;
revoke execute on function public.delete_bring_item(uuid) from public, anon;
grant execute on function public.add_module(uuid, text) to authenticated;
grant execute on function public.remove_module(uuid, text) to authenticated;
grant execute on function public.add_bring_items(uuid, jsonb) to authenticated;
grant execute on function public.take_bring_item(uuid, boolean) to authenticated;
grant execute on function public.set_bring_item_done(uuid, boolean) to authenticated;
grant execute on function public.delete_bring_item(uuid) to authenticated;
