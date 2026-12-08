-- H4 · Invitaciones por enlace y respuesta sin cuenta (PLAN.md §6.4 y §6.5)

-- ---------------------------------------------------------------------------
-- Datos públicos de un plan a partir de un token (personal o general).
-- Lo puede llamar cualquiera con el enlace (también sin sesión).
-- No expone teléfonos ni tokens de otras personas.
-- ---------------------------------------------------------------------------
create or replace function public.get_invite(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_kind text;
  v_plan public.plans%rowtype;
  v_part public.plan_participants%rowtype;
  v_place jsonb;
  v_me uuid;
begin
  if p_token is null or char_length(p_token) < 10 or char_length(p_token) > 64 then
    return null;
  end if;

  select * into v_part from public.plan_participants where invite_token = p_token;
  if v_part.id is not null then
    v_kind := 'personal';
    select * into v_plan from public.plans where id = v_part.plan_id;
  else
    select * into v_plan from public.plans where share_token = p_token;
    if v_plan.id is null then
      return null;
    end if;
    v_kind := 'share';
  end if;

  if v_uid is not null then
    select id into v_me from public.plan_participants where plan_id = v_plan.id and user_id = v_uid;
  end if;

  select jsonb_build_object('name', name, 'address', address, 'lat', lat, 'lng', lng,
                            'maps_url', maps_url, 'notes', notes)
    into v_place
    from public.plan_places where plan_id = v_plan.id and is_official;

  return jsonb_build_object(
    'kind', v_kind,
    'plan', jsonb_build_object(
      'id', v_plan.id,
      'title', v_plan.title,
      'emoji', v_plan.emoji,
      'status', v_plan.status,
      'starts_at', v_plan.starts_at,
      'all_day', v_plan.all_day,
      'whatsapp_group_url', v_plan.whatsapp_group_url
    ),
    'place', v_place,
    'key_info', coalesce((
      select jsonb_agg(jsonb_build_object('label', label, 'value', value, 'icon', icon) order by sort_order)
        from public.plan_key_info where plan_id = v_plan.id), '[]'::jsonb),
    'organizer', (
      select coalesce(nullif(pr.display_name, ''), pp.guest_name)
        from public.plan_participants pp
        left join public.profiles pr on pr.id = pp.user_id
       where pp.plan_id = v_plan.id and pp.role = 'organizer'
       limit 1),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', pp.id,
               'name', coalesce(nullif(pr.display_name, ''), pp.guest_name, 'Invitado'),
               'rsvp', pp.rsvp,
               'claimed', pp.user_id is not null)
             order by pp.created_at)
        from public.plan_participants pp
        left join public.profiles pr on pr.id = pp.user_id
       where pp.plan_id = v_plan.id), '[]'::jsonb),
    'invitee', case when v_kind = 'personal' then jsonb_build_object(
      'id', v_part.id,
      'name', coalesce((select nullif(display_name, '') from public.profiles where id = v_part.user_id), v_part.guest_name),
      'rsvp', v_part.rsvp,
      'note', v_part.rsvp_note,
      'claimed', v_part.user_id is not null,
      'is_me', v_part.user_id is not null and v_part.user_id = v_uid
    ) end,
    'my_participant_id', v_me
  );
end;
$$;

revoke execute on function public.get_invite(text) from public;
grant execute on function public.get_invite(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Vincular al usuario actual (también anónimo) con su sitio en el plan.
-- - Enlace personal: se queda con esa invitación si está libre.
-- - Enlace general: elige un invitado pendiente o entra como nuevo.
-- Si el perfil no tiene nombre, se le pone el de la invitación.
-- Devuelve el id del plan.
-- ---------------------------------------------------------------------------
create or replace function public.claim_invite(
  p_token text,
  p_participant_id uuid default null,
  p_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_part public.plan_participants%rowtype;
  v_plan public.plans%rowtype;
  v_existing uuid;
  v_name text := nullif(left(btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), 40), '');
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_part from public.plan_participants where invite_token = p_token;
  if v_part.id is not null then
    select * into v_plan from public.plans where id = v_part.plan_id;
  else
    select * into v_plan from public.plans where share_token = p_token;
  end if;
  if v_plan.id is null then
    raise exception 'invalid_token' using errcode = '22023';
  end if;
  if v_plan.status in ('cancelled','done') then
    raise exception 'plan_closed' using errcode = '22023';
  end if;

  select id into v_existing from public.plan_participants where plan_id = v_plan.id and user_id = v_uid;

  if v_existing is null then
    if v_part.id is null and p_participant_id is not null then
      -- Enlace general: "soy este invitado pendiente".
      select * into v_part from public.plan_participants
       where id = p_participant_id and plan_id = v_plan.id;
      if v_part.id is null then
        raise exception 'invalid_participant' using errcode = '22023';
      end if;
    end if;

    if v_part.id is not null then
      if v_part.user_id is not null and v_part.user_id <> v_uid then
        raise exception 'invite_taken' using errcode = '42501';
      end if;
      update public.plan_participants
         set user_id = v_uid,
             guest_name = coalesce(v_name, guest_name)
       where id = v_part.id;
    else
      if v_name is null then
        raise exception 'name_required' using errcode = '22023';
      end if;
      insert into public.plan_participants (plan_id, user_id, guest_name)
      values (v_plan.id, v_uid, v_name);
    end if;

    insert into public.plan_events (plan_id, actor_id, type, payload)
    values (v_plan.id, v_uid, 'participant_joined',
            jsonb_build_object('via', case when v_part.id is null then 'share' else 'invite' end));
  end if;

  -- Perfil sin nombre (invitado anónimo): usar el de la invitación.
  update public.profiles
     set display_name = coalesce(v_name, v_part.guest_name, display_name),
         onboarded_at = coalesce(onboarded_at, now())
   where id = v_uid and display_name = '' and coalesce(v_name, v_part.guest_name) is not null;

  return v_plan.id;
end;
$$;

revoke execute on function public.claim_invite(text, uuid, text) from public, anon;
grant execute on function public.claim_invite(text, uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Para quien organiza: enlaces personales y teléfonos de los invitados.
-- ---------------------------------------------------------------------------
create or replace function public.get_invite_links(p_plan_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'share_token', (select share_token from public.plans where id = p_plan_id),
    'people', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', pp.id,
               'name', coalesce(nullif(pr.display_name, ''), pp.guest_name, 'Invitado'),
               'phone', coalesce(pp.guest_phone, pr.phone),
               'invite_token', pp.invite_token,
               'rsvp', pp.rsvp,
               'role', pp.role,
               'claimed', pp.user_id is not null)
             order by pp.created_at)
        from public.plan_participants pp
        left join public.profiles pr on pr.id = pp.user_id
       where pp.plan_id = p_plan_id), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.get_invite_links(uuid) from public, anon;
grant execute on function public.get_invite_links(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Vincular (o quitar) el grupo de WhatsApp del plan.
-- ---------------------------------------------------------------------------
create or replace function public.set_whatsapp_group(p_plan_id uuid, p_url text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text := nullif(btrim(p_url), '');
begin
  if not public.is_plan_organizer(p_plan_id) then
    raise exception 'not_organizer' using errcode = '42501';
  end if;
  if v_url is not null and v_url !~ '^https://chat\.whatsapp\.com/[A-Za-z0-9]+$' then
    raise exception 'invalid_url' using errcode = '22023';
  end if;
  update public.plans set whatsapp_group_url = v_url where id = p_plan_id;
end;
$$;

revoke execute on function public.set_whatsapp_group(uuid, text) from public, anon;
grant execute on function public.set_whatsapp_group(uuid, text) to authenticated;
