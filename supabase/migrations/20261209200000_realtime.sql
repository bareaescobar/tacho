-- H9 · Realtime en la ficha del plan (asistencia, lista, lugar, votos, fotos).
-- Realtime respeta la RLS: cada cual solo recibe cambios de sus planes.
do $$
declare
  t text;
begin
  foreach t in array array[
    'plans','plan_participants','plan_places','plan_events','bring_items','poll_votes','plan_photos'
  ] loop
    if not exists (
      select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
