import "server-only";

import { startOfDay } from "date-fns";

import { inMadrid } from "@/lib/dates";
import type { PlanStatus, Rsvp } from "@/lib/plans/status";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/types";
import { getSession } from "@/server/auth";

export type Plan = Tables<"plans">;

export type ParticipantView = {
  id: string;
  userId: string | null;
  name: string;
  avatarUrl: string | null;
  role: "organizer" | "co_organizer" | "guest";
  rsvp: Rsvp;
  rsvpNote: string | null;
  respondedAt: string | null;
  isSubstitute: boolean;
  isMe: boolean;
};

export type PlanSummary = {
  plan: Plan;
  myRsvp: Rsvp;
  participants: { rsvp: Rsvp }[];
};

export type PlaceView = Tables<"plan_places">;
export type KeyInfoView = Tables<"plan_key_info">;

export type PlanEventView = {
  id: string;
  type: string;
  actorName: string | null;
  payload: Record<string, unknown>;
  createdAt: string;
};

// Los cancelados se siguen mostrando (con su etiqueta) para que nadie se presente.
const LIVE_STATUSES: PlanStatus[] = ["draft", "proposed", "confirmed", "ongoing", "cancelled"];

/** Inicio: planes vivos en los que participo, de hoy en adelante (o sin fecha). */
export async function getHomePlans(now: Date = new Date()): Promise<{
  upcoming: PlanSummary[];
  pending: PlanSummary[];
}> {
  const { user } = await getSession();
  if (!user) return { upcoming: [], pending: [] };
  const supabase = await createClient();
  const todayStart = new Date(startOfDay(inMadrid(now)).getTime()).toISOString();

  const { data: mine, error } = await supabase
    .from("plan_participants")
    .select("rsvp, plan:plans!inner(*)")
    .eq("user_id", user.id)
    .in("plan.status", LIVE_STATUSES)
    .or(`starts_at.is.null,starts_at.gte.${todayStart}`, { referencedTable: "plan" });
  if (error) {
    console.error("[plans] Inicio:", error);
    throw new Error("No se pudieron cargar los planes");
  }

  const rows = (mine ?? []).filter((r) => r.plan);
  const ids = rows.map((r) => r.plan.id);
  const counts = new Map<string, { rsvp: Rsvp }[]>();
  if (ids.length) {
    const { data: all, error: allError } = await supabase
      .from("plan_participants")
      .select("plan_id, rsvp")
      .in("plan_id", ids);
    if (allError) console.error("[plans] Asistencia de Inicio:", allError);
    for (const p of all ?? []) {
      const list = counts.get(p.plan_id) ?? [];
      list.push({ rsvp: p.rsvp as Rsvp });
      counts.set(p.plan_id, list);
    }
  }

  const summaries: PlanSummary[] = rows
    .map((r) => ({
      plan: r.plan,
      myRsvp: r.rsvp as Rsvp,
      participants: counts.get(r.plan.id) ?? [],
    }))
    .sort((a, b) => {
      // Con fecha primero (más cercana antes); sin fecha al final, por creación.
      const sa = a.plan.starts_at,
        sb = b.plan.starts_at;
      if (sa && sb) return sa.localeCompare(sb);
      if (sa) return -1;
      if (sb) return 1;
      return b.plan.created_at.localeCompare(a.plan.created_at);
    });

  return {
    upcoming: summaries,
    pending: summaries.filter((s) => s.myRsvp === "pending" && s.plan.status !== "cancelled"),
  };
}

/** Ficha del plan. null si no existe o no participo (RLS). */
export async function getPlanDetail(planId: string): Promise<{
  plan: Plan;
  participants: ParticipantView[];
  me: ParticipantView | null;
  events: PlanEventView[];
  places: PlaceView[];
  keyInfo: KeyInfoView[];
} | null> {
  const { user } = await getSession();
  if (!user) return null;
  const supabase = await createClient();

  const { data: plan, error } = await supabase
    .from("plans")
    .select("*")
    .eq("id", planId)
    .maybeSingle();
  if (error) {
    // id con formato no válido → 22P02: lo tratamos como "no existe".
    if (error.code !== "22P02") console.error("[plans] Ficha:", error);
    return null;
  }
  if (!plan) return null;

  const [
    { data: parts, error: partsError },
    { data: events, error: eventsError },
    { data: places, error: placesError },
    { data: keyInfo, error: keyInfoError },
  ] = await Promise.all([
    supabase
      .from("plan_participants")
      .select(
        "id, user_id, guest_name, role, rsvp, rsvp_note, responded_at, is_substitute, created_at, profile:profiles(display_name, avatar_url)",
      )
      .eq("plan_id", planId)
      .order("created_at"),
    supabase
      .from("plan_events")
      .select("id, type, payload, created_at, actor:profiles(display_name)")
      .eq("plan_id", planId)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("plan_places")
      .select("*")
      .eq("plan_id", planId)
      .order("is_official", { ascending: false })
      .order("sort_order"),
    supabase.from("plan_key_info").select("*").eq("plan_id", planId).order("sort_order"),
  ]);
  if (placesError) console.error("[plans] Lugares:", placesError);
  if (keyInfoError) console.error("[plans] Info clave:", keyInfoError);
  if (partsError) console.error("[plans] Participantes:", partsError);
  if (eventsError) console.error("[plans] Historial:", eventsError);

  const participants: ParticipantView[] = (parts ?? []).map((p) => ({
    id: p.id,
    userId: p.user_id,
    name: p.profile?.display_name || p.guest_name || "Invitado",
    avatarUrl: p.profile?.avatar_url ?? null,
    role: p.role as ParticipantView["role"],
    rsvp: p.rsvp as Rsvp,
    rsvpNote: p.rsvp_note,
    respondedAt: p.responded_at,
    isSubstitute: p.is_substitute,
    isMe: p.user_id === user.id,
  }));

  return {
    plan,
    places: places ?? [],
    keyInfo: keyInfo ?? [],
    participants,
    me: participants.find((p) => p.isMe) ?? null,
    events: (events ?? []).map((e) => ({
      id: e.id,
      type: e.type,
      actorName: e.actor?.display_name ?? null,
      payload: (e.payload ?? {}) as Record<string, unknown>,
      createdAt: e.created_at,
    })),
  };
}

export type KnownPerson = { id: string; name: string; avatarUrl: string | null };

/** Mis amigos sin cuenta (agenda privada), con su WhatsApp, para invitarlos otra vez. */
export async function getPastGuests(): Promise<{ name: string; phone: string | null }[]> {
  const { user } = await getSession();
  if (!user || user.isAnonymous) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .select("name, phone")
    .eq("owner_id", user.id)
    .is("linked_user_id", null)
    .eq("hidden", false)
    .order("updated_at", { ascending: false })
    .limit(60);
  if (error) {
    console.error("[plans] Amigos sin cuenta:", error);
    return [];
  }
  return data ?? [];
}

/** Personas con cuenta con las que ya he compartido planes (para "Quién"). */
export async function getKnownPeople(limit = 24): Promise<KnownPerson[]> {
  const { user } = await getSession();
  if (!user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_participants")
    .select("user_id, created_at, profile:profiles(id, display_name, avatar_url)")
    .not("user_id", "is", null)
    .neq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) {
    console.error("[plans] Personas conocidas:", error);
    return [];
  }
  const seen = new Map<string, KnownPerson>();
  for (const row of data ?? []) {
    const p = row.profile;
    if (!p || seen.has(p.id) || !p.display_name) continue;
    seen.set(p.id, { id: p.id, name: p.display_name, avatarUrl: p.avatar_url });
    if (seen.size >= limit) break;
  }
  // También la gente de mis cuadrillas, aunque aún no hayamos quedado.
  const { data: crewMates } = await supabase
    .from("crew_members")
    .select("user_id, profile:profiles(id, display_name, avatar_url)")
    .neq("user_id", user.id)
    .limit(200);
  for (const row of crewMates ?? []) {
    const p = row.profile;
    if (!p || seen.has(p.id) || !p.display_name) continue;
    seen.set(p.id, { id: p.id, name: p.display_name, avatarUrl: p.avatar_url });
  }
  return [...seen.values()];
}

/** Todos mis planes (también pasados y cancelados) con su sitio, para el buscador. */
export async function getSearchablePlans(): Promise<(PlanSummary & { place: string | null })[]> {
  const { user } = await getSession();
  if (!user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_participants")
    .select(
      "rsvp, plan:plans!inner(*, places:plan_places(name, is_official), parts:plan_participants(rsvp))",
    )
    .eq("user_id", user.id)
    .limit(500);
  if (error) {
    console.error("[plans] Buscador:", error);
    return [];
  }
  return (data ?? [])
    .filter((r) => r.plan)
    .map(({ rsvp, plan: { places, parts, ...plan } }) => ({
      plan,
      myRsvp: rsvp as Rsvp,
      participants: parts.map((p) => ({ rsvp: p.rsvp as Rsvp })),
      place: places.find((p) => p.is_official)?.name ?? places[0]?.name ?? null,
    }));
}
