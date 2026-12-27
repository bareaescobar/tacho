-- Las tablas puente del amigo invisible enlazaban plans y plan_participants a
-- la vez y PostgREST ya no sabía qué relación usar en `plan:plans(...)`.
-- Se quita el enlace directo a plans: se borran igual en cascada por el participante.
alter table public.secret_santa_exclusions drop constraint secret_santa_exclusions_plan_id_fkey;
alter table public.secret_santa_assignments drop constraint secret_santa_assignments_plan_id_fkey;
alter table public.secret_santa_wishes drop constraint secret_santa_wishes_plan_id_fkey;
notify pgrst, 'reload schema';
