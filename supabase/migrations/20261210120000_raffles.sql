-- H11 · Ruleta y equipos (PLAN.md §4 y §6.10).
-- El sorteo se hace aquí, en el servidor. Es verificable: los candidatos se
-- ordenan por sha256('<semilla>:<id>') y la semilla queda guardada.
-- src/lib/raffle repite el cálculo para comprobarlo.

create table public.raffles (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  kind text not null default 'pick' check (kind in ('pick','teams')),
  title text not null check (char_length(title) between 1 and 80),
  candidate_ids uuid[] not null,
  winner_participant_id uuid references public.plan_participants (id) on delete set null,
  team_count int check (team_count is null or team_count between 2 and 6),
  teams jsonb,
  seed text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index raffles_plan_idx on public.raffles (plan_id, created_at desc);

alter table public.raffles enable row level security;
create policy "raffles: los ven los del plan" on public.raffles
  for select to authenticated using ((select public.is_plan_member(plan_id)));
revoke all on public.raffles from anon, authenticated;
grant select on public.raffles to authenticated;

-- Orden verificable de los candidatos según la semilla.
create or replace function public.raffle_order(p_seed text, p_ids uuid[])
returns uuid[]
language sql
immutable
set search_path = ''
as $$
  select coalesce(array_agg(id order by
           encode(extensions.digest(convert_to(p_seed || ':' || id::text, 'UTF8'), 'sha256'), 'hex'),
           id), '{}')
    from unnest(p_ids) as id;
$$;

create or replace function public.draw_raffle(
  p_plan_id uuid,
  p_title text,
  p_kind text,
  p_candidates uuid[],
  p_team_count int default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_ids uuid[];
  v_order uuid[];
  v_seed text := encode(extensions.gen_random_bytes(16), 'hex');
  v_teams jsonb;
  v_winner uuid;
  v_id uuid;
  v_names text;
begin
  if not public.is_plan_member(p_plan_id) then
    raise exception 'not_member' using errcode = '42501';
  end if;
  perform public._assert_plan_not_cancelled(p_plan_id);
  perform public._assert_module(p_plan_id, 'raffle');
  if p_kind not in ('pick','teams') or char_length(btrim(coalesce(p_title, ''))) not between 1 and 80 then
    raise exception 'invalid_raffle' using errcode = '22023';
  end if;
  select array_agg(distinct pp.id) into v_ids
    from public.plan_participants pp
   where pp.plan_id = p_plan_id and pp.id = any (p_candidates);
  if coalesce(array_length(v_ids, 1), 0) <> coalesce(array_length(p_candidates, 1), 0)
     or coalesce(array_length(v_ids, 1), 0) < 2 then
    raise exception 'not_enough_candidates' using errcode = '22023';
  end if;
  if p_kind = 'teams' and (p_team_count is null or p_team_count < 2 or p_team_count > 6
                           or p_team_count > array_length(v_ids, 1)) then
    raise exception 'invalid_team_count' using errcode = '22023';
  end if;
  if (select count(*) from public.raffles where plan_id = p_plan_id) >= 100 then
    raise exception 'too_many_raffles' using errcode = '22023';
  end if;

  v_order := public.raffle_order(v_seed, v_ids);
  if p_kind = 'pick' then
    v_winner := v_order[1];
  else
    -- Reparto en orden: 1º al equipo 1, 2º al 2…
    select jsonb_agg(team order by t)
      into v_teams
      from (
        select t, jsonb_agg(v_order[i] order by i) as team
          from generate_series(1, array_length(v_order, 1)) as i,
               lateral (select ((i - 1) % p_team_count) + 1 as t) x
         group by t
      ) s;
  end if;

  insert into public.raffles (plan_id, kind, title, candidate_ids, winner_participant_id,
                              team_count, teams, seed, created_by)
  values (p_plan_id, p_kind, btrim(p_title), v_ids, v_winner,
          case when p_kind = 'teams' then p_team_count end, v_teams, v_seed, v_uid)
  returning id into v_id;

  select coalesce(nullif(pr.display_name, ''), pp.guest_name) into v_names
    from public.plan_participants pp left join public.profiles pr on pr.id = pp.user_id
   where pp.id = v_winner;
  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, 'raffle_done',
          jsonb_build_object('title', btrim(p_title), 'kind', p_kind, 'winner', v_names,
                             'team_count', p_team_count));
  return v_id;
end;
$$;

alter publication supabase_realtime add table public.raffles;

revoke execute on function public.draw_raffle(uuid, text, text, uuid[], int) from public, anon;
grant execute on function public.draw_raffle(uuid, text, text, uuid[], int) to authenticated;
