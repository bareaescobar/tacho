-- Planes en los que he invitado a un contacto de mi agenda (para su ficha).
create or replace function public.get_contact_plans(p_contact_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', p.id, 'title', p.title, 'emoji', p.emoji, 'template_key', p.template_key,
           'starts_at', p.starts_at, 'status', p.status, 'rsvp', pp.rsvp)
         order by p.starts_at desc nulls first), '[]'::jsonb)
    from public.plan_participants pp
    join public.contacts c on c.id = pp.contact_id and c.owner_id = (select auth.uid())
    join public.plans p on p.id = pp.plan_id
   where pp.contact_id = p_contact_id
     and public.is_plan_member(p.id);
$$;

revoke execute on function public.get_contact_plans(uuid) from public, anon;
grant execute on function public.get_contact_plans(uuid) to authenticated;
