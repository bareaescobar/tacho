-- Corrige una referencia ambigua en el sorteo.
-- El sorteo: permutación sin puntos fijos que respeta las exclusiones.
create or replace function public.draw_secret_santa(p_plan_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_ids uuid[];
  v_perm uuid[];
  v_n int;
  v_ok boolean := false;
  v_try int := 0;
  i int;
  v_users uuid[];
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  perform public._assert_plan_not_cancelled(p_plan_id);
  perform public._assert_module(p_plan_id, 'secret_santa');
  insert into public.secret_santa (plan_id) values (p_plan_id) on conflict do nothing;
  perform 1 from public.secret_santa where plan_id = p_plan_id for update;
  if exists (select 1 from public.secret_santa where plan_id = p_plan_id and drawn_at is not null) then
    raise exception 'already_drawn' using errcode = '22023';
  end if;

  v_ids := public._secret_santa_pool(p_plan_id);
  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n < 3 then
    raise exception 'not_enough_people' using errcode = '22023';
  end if;

  while not v_ok and v_try < 3000 loop
    v_try := v_try + 1;
    select array_agg(x order by extensions.gen_random_bytes(8)) into v_perm from unnest(v_ids) x;
    v_ok := true;
    for i in 1 .. v_n loop
      if v_perm[i] = v_ids[i] or exists (
        select 1 from public.secret_santa_exclusions e
         where e.plan_id = p_plan_id
           and e.a_participant_id = least(v_ids[i], v_perm[i])
           and e.b_participant_id = greatest(v_ids[i], v_perm[i])
      ) then
        v_ok := false;
        exit;
      end if;
    end loop;
  end loop;
  if not v_ok then
    raise exception 'impossible_draw' using errcode = '22023';
  end if;

  insert into public.secret_santa_assignments
    (plan_id, giver_participant_id, receiver_participant_id, giver_user_id)
  select p_plan_id, v_ids[g.k], v_perm[g.k], pp.user_id
    from generate_series(1, v_n) as g(k)
    join public.plan_participants pp on pp.id = v_ids[g.k];
  update public.secret_santa set drawn_at = now() where plan_id = p_plan_id;
  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, 'secret_santa_drawn', jsonb_build_object('count', v_n));

  select array_agg(user_id) into v_users from public.plan_participants where id = any (v_ids);
  perform public._push_notify(jsonb_build_object(
    'type', 'santa_drawn',
    'user_ids', to_jsonb(v_users),
    'payload', jsonb_build_object(
      'santa_id', p_plan_id,
      'title', (select title from public.plans where id = p_plan_id))));
end;
$$;

