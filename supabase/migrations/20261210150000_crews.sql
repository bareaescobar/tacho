-- H12 · Cuadrillas (PLAN.md §4 y §6.13): crear, unirse por enlace y plan con cuadrilla.

create table public.crews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  emoji text check (emoji is null or char_length(emoji) <= 16),
  created_by uuid references public.profiles (id) on delete set null,
  invite_token text not null unique default encode(extensions.gen_random_bytes(12), 'base64'),
  created_at timestamptz not null default now()
);
-- Token apto para URL.
update public.crews set invite_token = translate(invite_token, '+/=', '-_');
alter table public.crews alter column invite_token
  set default translate(encode(extensions.gen_random_bytes(12), 'base64'), '+/=', '-_');

create table public.crew_members (
  crew_id uuid not null references public.crews (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null default 'member' check (role in ('admin','member')),
  created_at timestamptz not null default now(),
  primary key (crew_id, user_id)
);
create index crew_members_user_idx on public.crew_members (user_id);

alter table public.plans
  add constraint plans_crew_id_fkey foreign key (crew_id) references public.crews (id) on delete set null;
create index plans_crew_idx on public.plans (crew_id) where crew_id is not null;

create or replace function public.is_crew_member(p_crew_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.crew_members where crew_id = p_crew_id and user_id = (select auth.uid()));
$$;
create or replace function public.is_crew_admin(p_crew_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.crew_members
     where crew_id = p_crew_id and user_id = (select auth.uid()) and role = 'admin');
$$;
revoke execute on function public.is_crew_member(uuid) from public, anon;
revoke execute on function public.is_crew_admin(uuid) from public, anon;
grant execute on function public.is_crew_member(uuid) to authenticated;
grant execute on function public.is_crew_admin(uuid) to authenticated;

alter table public.crews enable row level security;
alter table public.crew_members enable row level security;
create policy "crews: las ven sus miembros" on public.crews
  for select to authenticated using ((select public.is_crew_member(id)));
create policy "crew_members: los ven los de la cuadrilla" on public.crew_members
  for select to authenticated using ((select public.is_crew_member(crew_id)));
revoke all on public.crews, public.crew_members from anon, authenticated;
grant select on public.crew_members to authenticated;
-- El token solo lo ve quien puede invitar (vía get_crew_invite_token).
grant select (id, name, emoji, created_by, created_at) on public.crews to authenticated;

-- Compartir cuadrilla también cuenta para ver perfiles y añadir a planes.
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
  ) or exists (
    select 1
      from public.crew_members mine
      join public.crew_members theirs on theirs.crew_id = mine.crew_id
     where mine.user_id = (select auth.uid())
       and theirs.user_id = p_user_id
  );
$$;

create or replace function public.create_crew(p_name text, p_emoji text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_id uuid;
begin
  if v_uid is null or coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'account_required' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 40 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  if (select count(*) from public.crew_members where user_id = v_uid) >= 30 then
    raise exception 'too_many_crews' using errcode = '22023';
  end if;
  insert into public.crews (name, emoji, created_by)
  values (btrim(p_name), nullif(btrim(coalesce(p_emoji, '')), ''), v_uid)
  returning id into v_id;
  insert into public.crew_members (crew_id, user_id, role) values (v_id, v_uid, 'admin');
  return v_id;
end;
$$;

create or replace function public.update_crew(p_crew_id uuid, p_name text, p_emoji text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_crew_admin(p_crew_id) then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_name, ''))) not between 1 and 40 then
    raise exception 'invalid_name' using errcode = '22023';
  end if;
  update public.crews
     set name = btrim(p_name), emoji = nullif(btrim(coalesce(p_emoji, '')), '')
   where id = p_crew_id;
end;
$$;

create or replace function public.get_crew_invite_token(p_crew_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select invite_token from public.crews where id = p_crew_id and public.is_crew_member(p_crew_id);
$$;

-- Pantalla pública de invitación (/c/<token>): solo lo justo.
create or replace function public.get_crew_invite(p_token text)
returns table (crew_id uuid, name text, emoji text, member_count int, members text[], is_member boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.name, c.emoji,
         (select count(*)::int from public.crew_members m where m.crew_id = c.id),
         (select array_agg(split_part(coalesce(nullif(p.display_name, ''), 'Alguien'), ' ', 1)
                           order by m.created_at)
            from (select * from public.crew_members m2 where m2.crew_id = c.id
                   order by m2.created_at limit 8) m
            join public.profiles p on p.id = m.user_id),
         exists (select 1 from public.crew_members m
                  where m.crew_id = c.id and m.user_id = (select auth.uid()))
    from public.crews c
   where c.invite_token = p_token;
$$;

create or replace function public.join_crew(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_crew uuid;
begin
  if v_uid is null or coalesce((select (auth.jwt() ->> 'is_anonymous')::boolean), false) then
    raise exception 'account_required' using errcode = '42501';
  end if;
  select id into v_crew from public.crews where invite_token = p_token;
  if v_crew is null then
    raise exception 'invalid_token' using errcode = 'P0002';
  end if;
  if (select count(*) from public.crew_members where crew_id = v_crew) >= 50 then
    raise exception 'crew_full' using errcode = '22023';
  end if;
  insert into public.crew_members (crew_id, user_id) values (v_crew, v_uid)
  on conflict do nothing;
  return v_crew;
end;
$$;

-- Salir (o, si eres admin, echar a alguien). Si se queda sin admin, el más antiguo pasa a serlo.
create or replace function public.remove_crew_member(p_crew_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if p_user_id <> v_uid and not public.is_crew_admin(p_crew_id) then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  delete from public.crew_members where crew_id = p_crew_id and user_id = p_user_id;
  if not exists (select 1 from public.crew_members where crew_id = p_crew_id) then
    delete from public.crews where id = p_crew_id;
  elsif not exists (select 1 from public.crew_members where crew_id = p_crew_id and role = 'admin') then
    update public.crew_members set role = 'admin'
     where crew_id = p_crew_id
       and user_id = (select user_id from public.crew_members where crew_id = p_crew_id
                       order by created_at limit 1);
  end if;
end;
$$;

-- Vincular un plan a una cuadrilla (quien organiza y es de la cuadrilla).
create or replace function public.set_plan_crew(p_plan_id uuid, p_crew_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  if p_crew_id is not null and not public.is_crew_member(p_crew_id) then
    raise exception 'not_crew_member' using errcode = '42501';
  end if;
  update public.plans set crew_id = p_crew_id where id = p_plan_id;
end;
$$;

revoke execute on function public.create_crew(text, text) from public, anon;
revoke execute on function public.update_crew(uuid, text, text) from public, anon;
revoke execute on function public.get_crew_invite_token(uuid) from public, anon;
revoke execute on function public.join_crew(text) from public, anon;
revoke execute on function public.remove_crew_member(uuid, uuid) from public, anon;
revoke execute on function public.set_plan_crew(uuid, uuid) from public, anon;
grant execute on function public.create_crew(text, text) to authenticated;
grant execute on function public.update_crew(uuid, text, text) to authenticated;
grant execute on function public.get_crew_invite_token(uuid) to authenticated;
grant execute on function public.join_crew(text) to authenticated;
grant execute on function public.remove_crew_member(uuid, uuid) to authenticated;
grant execute on function public.set_plan_crew(uuid, uuid) to authenticated;
grant execute on function public.get_crew_invite(text) to anon, authenticated;
