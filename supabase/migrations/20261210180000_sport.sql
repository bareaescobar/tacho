-- H13 Deporte: plazas (max_participants), suplentes y "falta uno".
-- Misma regla que src/lib/sport/index.ts.

-- Sube suplentes a titulares mientras haya hueco. Devuelve cuántos subieron.
create or replace function public._fill_spots(p_plan_id uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max int;
  v_playing int;
  v_count int := 0;
  r record;
begin
  select max_participants into v_max from public.plans where id = p_plan_id;
  if v_max is null then
    return 0;
  end if;
  select count(*) into v_playing from public.plan_participants
   where plan_id = p_plan_id and rsvp in ('going','partial') and not is_substitute;

  for r in
    select pp.id, pp.user_id, coalesce(nullif(pr.display_name, ''), pp.guest_name, 'Alguien') as name
      from public.plan_participants pp
      left join public.profiles pr on pr.id = pp.user_id
     where pp.plan_id = p_plan_id and pp.rsvp in ('going','partial') and pp.is_substitute
     order by pp.responded_at nulls last, pp.id
     limit greatest(v_max - v_playing, 0)
  loop
    update public.plan_participants set is_substitute = false where id = r.id;
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (p_plan_id, null, 'substitute_promoted',
            jsonb_build_object('participant_id', r.id, 'user_id', r.user_id, 'name', r.name));
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke execute on function public._fill_spots(uuid) from public, anon, authenticated;

-- Si queda hueco sin suplentes, "falta uno" en el historial.
create or replace function public._after_spot_freed(p_plan_id uuid, p_actor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_max int;
  v_playing int;
begin
  select max_participants into v_max from public.plans where id = p_plan_id;
  if v_max is null then
    return;
  end if;
  perform public._fill_spots(p_plan_id);
  select count(*) into v_playing from public.plan_participants
   where plan_id = p_plan_id and rsvp in ('going','partial') and not is_substitute;
  if v_playing < v_max then
    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (p_plan_id, p_actor, 'spot_opened',
            jsonb_build_object('missing', v_max - v_playing, 'max', v_max));
  end if;
end;
$$;
revoke execute on function public._after_spot_freed(uuid, uuid) from public, anon, authenticated;

-- Responder: con plazas, quien dice "Voy" con el cupo lleno entra de suplente;
-- si un titular deja de ir, sube el primer suplente (o queda "falta uno").
create or replace function public.respond_to_plan(
  p_plan_id uuid,
  p_rsvp text,
  p_note text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_part public.plan_participants%rowtype;
  v_plan public.plans%rowtype;
  v_note text := nullif(btrim(p_note), '');
  v_event text;
  v_was boolean;
  v_now boolean := p_rsvp in ('going','partial');
  v_sub boolean;
  v_playing int;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_rsvp not in ('going','partial','maybe','not_going') then
    raise exception 'invalid_rsvp' using errcode = '22023';
  end if;
  if v_note is not null and char_length(v_note) > 140 then
    raise exception 'note_too_long' using errcode = '22023';
  end if;

  -- Bloqueo del plan: las plazas se reparten de una en una.
  select * into v_plan from public.plans where id = p_plan_id for update;
  select * into v_part from public.plan_participants
   where plan_id = p_plan_id and user_id = v_uid
   for update;
  if v_plan.id is null or v_part.id is null then
    raise exception 'not_participant' using errcode = '42501';
  end if;
  if v_plan.status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;

  if v_part.rsvp = p_rsvp and v_part.rsvp_note is not distinct from v_note then
    return null;
  end if;

  v_was := v_part.rsvp in ('going','partial');
  v_sub := v_part.is_substitute;
  if not v_now then
    v_sub := false;
  elsif not v_was then
    select count(*) into v_playing from public.plan_participants
     where plan_id = p_plan_id and id <> v_part.id
       and rsvp in ('going','partial') and not is_substitute;
    v_sub := v_plan.max_participants is not null and v_playing >= v_plan.max_participants;
  end if;

  update public.plan_participants
     set rsvp = p_rsvp, rsvp_note = v_note, responded_at = now(), is_substitute = v_sub
   where id = v_part.id;

  v_event := case
    when v_plan.status = 'confirmed'
      and v_part.rsvp in ('going','partial')
      and p_rsvp in ('not_going','maybe')
    then 'participant_dropped'
    else 'rsvp_changed'
  end;

  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, v_uid, v_event,
          jsonb_build_object('from', v_part.rsvp, 'to', p_rsvp, 'note', v_note,
                             'substitute', v_sub));

  -- Un titular deja hueco.
  if v_was and not v_now and not v_part.is_substitute then
    perform public._after_spot_freed(p_plan_id, v_uid);
  end if;

  return v_event;
end;
$$;
revoke execute on function public.respond_to_plan(uuid, text, text) from public, anon;
grant execute on function public.respond_to_plan(uuid, text, text) to authenticated;

-- Quitar a alguien también puede liberar plaza.
create or replace function public.remove_participant(p_participant_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.plan_participants%rowtype;
begin
  select * into v_row from public.plan_participants where id = p_participant_id;
  if v_row.id is null or not public.is_plan_organizer(v_row.plan_id) or v_row.role = 'organizer' then
    raise exception 'not_allowed' using errcode = '42501';
  end if;
  perform 1 from public.plans where id = v_row.plan_id for update;
  delete from public.plan_participants where id = p_participant_id;
  if v_row.rsvp in ('going','partial') and not v_row.is_substitute then
    perform public._fill_spots(v_row.plan_id);
  end if;
end;
$$;
revoke execute on function public.remove_participant(uuid) from public, anon;
grant execute on function public.remove_participant(uuid) to authenticated;

-- Plazas del plan (quien organiza). null = sin límite.
-- Subir el cupo sube suplentes; bajarlo no echa a nadie.
create or replace function public.set_plan_capacity(p_plan_id uuid, p_max int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_plan public.plans%rowtype;
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  if p_max is not null and p_max not between 2 and 100 then
    raise exception 'invalid_capacity' using errcode = '22023';
  end if;
  select * into v_plan from public.plans where id = p_plan_id for update;
  if v_plan.status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;
  if v_plan.max_participants is not distinct from p_max then
    return;
  end if;
  update public.plans set max_participants = p_max where id = p_plan_id;
  if p_max is null then
    update public.plan_participants set is_substitute = false
     where plan_id = p_plan_id and is_substitute;
  else
    perform public._fill_spots(p_plan_id);
  end if;
  insert into public.plan_events (plan_id, actor_id, type, payload)
  values (p_plan_id, (select auth.uid()), 'plan_updated',
          jsonb_build_object('capacity_from', v_plan.max_participants, 'capacity_to', p_max));
end;
$$;
revoke execute on function public.set_plan_capacity(uuid, int) from public, anon;
grant execute on function public.set_plan_capacity(uuid, int) to authenticated;

-- Push: "¡Hay hueco!" al suplente que entra.
create or replace function public._push_on_plan_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.type in ('participant_dropped','place_changed','time_changed','date_fixed','plan_done',
                  'substitute_promoted') then
    perform public._push_notify(jsonb_build_object(
      'type', new.type, 'plan_id', new.plan_id, 'actor_id', new.actor_id,
      'payload', coalesce(new.payload, '{}'::jsonb)));
  end if;
  return null;
end;
$$;
