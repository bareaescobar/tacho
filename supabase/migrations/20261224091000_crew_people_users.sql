-- add_crew_people también acepta personas con cuenta que conozco sin contacto guardado.
drop function if exists public.add_crew_people(uuid, uuid[]);

create or replace function public.add_crew_people(
  p_crew_id uuid,
  p_contact_ids uuid[],
  p_user_ids uuid[] default '{}'
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_c public.contacts%rowtype;
  v_user uuid;
  v_added integer := 0;
  v_n integer;
begin
  if v_uid is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'account_required' using errcode = '42501';
  end if;
  if not public.is_crew_member(p_crew_id) then
    raise exception 'not_crew_member' using errcode = '42501';
  end if;
  if cardinality(coalesce(p_contact_ids, '{}')) + cardinality(coalesce(p_user_ids, '{}')) > 50 then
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

  foreach v_user in array coalesce(p_user_ids, '{}') loop
    continue when v_user = v_uid or not public._knows_person(v_user);
    insert into public.crew_members (crew_id, user_id, role)
    values (p_crew_id, v_user, 'member')
    on conflict do nothing;
    get diagnostics v_n = row_count;
    v_added := v_added + v_n;
  end loop;

  if (select count(*) from public.crew_guests where crew_id = p_crew_id) > 60 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  return v_added;
end;
$$;

revoke execute on function public.add_crew_people(uuid, uuid[], uuid[]) from public, anon;
grant execute on function public.add_crew_people(uuid, uuid[], uuid[]) to authenticated;
