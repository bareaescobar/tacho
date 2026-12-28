-- La regla de porra_guesses llamaba a _my_participant_id, que los usuarios no pueden ejecutar.
drop policy "porra_guesses: solo la mía" on public.porra_guesses;
create policy "porra_guesses: solo la mía" on public.porra_guesses
  for select to authenticated
  using (exists (
    select 1 from public.plan_participants pp
     where pp.id = participant_id and pp.user_id = (select auth.uid())
  ));
