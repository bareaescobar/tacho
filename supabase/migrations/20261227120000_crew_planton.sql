-- H21 · Resumen del año: cada cuadrilla decide si quiere «Premio Plantón».
alter table public.crews add column planton_award boolean not null default false;
grant select (planton_award) on public.crews to authenticated;

create or replace function public.set_crew_planton(p_crew_id uuid, p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_crew_admin(p_crew_id) then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  update public.crews set planton_award = coalesce(p_enabled, false) where id = p_crew_id;
end;
$$;

revoke execute on function public.set_crew_planton(uuid, boolean) from public, anon;
grant execute on function public.set_crew_planton(uuid, boolean) to authenticated;
