import "server-only";

import { cache } from "react";

import { goalDue, personStats, type PersonStats, type SharedPlan } from "@/lib/people";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";

const ATTENDING = ["going", "partial"];

/** Planes a los que voy o fui (con mi valoración privada). */
const getMyAttendedPlans = cache(async (): Promise<SharedPlan[]> => {
  const { user } = await getSession();
  if (!user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_participants")
    .select("plan:plans!inner(id, title, emoji, template_key, starts_at, status)")
    .eq("user_id", user.id)
    .in("rsvp", ATTENDING)
    .neq("plan.status", "cancelled")
    .limit(1000);
  if (error) {
    console.error("[people] Mis planes:", error);
    return [];
  }
  const plans = (data ?? []).map((r) => r.plan).filter(Boolean);
  const ids = plans.map((p) => p.id);
  const { data: reviews, error: rError } = ids.length
    ? await supabase.from("plan_reviews").select("plan_id, rating").eq("user_id", user.id).in("plan_id", ids)
    : { data: [], error: null };
  if (rError) console.error("[people] Valoraciones:", rError);
  const rating = new Map((reviews ?? []).map((r) => [r.plan_id, r.rating]));
  return plans.map((p) => ({
    id: p.id,
    title: p.title,
    emoji: p.emoji,
    templateKey: p.template_key,
    startsAt: p.starts_at,
    status: p.status,
    myRating: rating.get(p.id) ?? null,
  }));
});

/** De mis planes, en cuáles fue (o va) cada persona. */
async function plansWith(personIds: string[]): Promise<Map<string, SharedPlan[]>> {
  const mine = await getMyAttendedPlans();
  const out = new Map<string, SharedPlan[]>(personIds.map((id) => [id, []]));
  if (!mine.length || !personIds.length) return out;
  const supabase = await createClient();
  const byId = new Map(mine.map((p) => [p.id, p]));
  const { data, error } = await supabase
    .from("plan_participants")
    .select("plan_id, user_id")
    .in("user_id", personIds)
    .in("plan_id", [...byId.keys()])
    .in("rsvp", ATTENDING);
  if (error) console.error("[people] Planes juntos:", error);
  for (const row of data ?? []) {
    const plan = byId.get(row.plan_id);
    if (plan && row.user_id) out.get(row.user_id)?.push(plan);
  }
  return out;
}

export type PersonCard = {
  id: string;
  name: string;
  avatarUrl: string | null;
  stats: PersonStats;
  goalDays: number | null;
  goalCreatedAt: string | null;
};

/** Ficha privada de una persona (PLAN.md §6.13). Nunca la ve la otra persona. */
export async function getPersonCard(personId: string): Promise<PersonCard | null> {
  const { user } = await getSession();
  if (!user || personId === user.id) return null;
  const supabase = await createClient();
  const [{ data: profile, error }, { data: goal }, together] = await Promise.all([
    supabase.from("profiles").select("id, display_name, avatar_url").eq("id", personId).maybeSingle(),
    supabase
      .from("person_goals")
      .select("every_days, created_at")
      .eq("owner_id", user.id)
      .eq("person_id", personId)
      .maybeSingle(),
    plansWith([personId]),
  ]);
  if (error) console.error("[people] Perfil:", error);
  if (!profile) return null;
  return {
    id: profile.id,
    name: profile.display_name || "Alguien",
    avatarUrl: profile.avatar_url,
    stats: personStats(together.get(personId) ?? []),
    goalDays: goal?.every_days ?? null,
    goalCreatedAt: goal?.created_at ?? null,
  };
}

export type GoalNudge = { personId: string; name: string; daysSince: number | null };

/** "¿Te apetece ver a X? Hace un mes 🙂": objetivos que ya tocan. */
export async function getGoalNudges(limit = 2): Promise<GoalNudge[]> {
  const { user } = await getSession();
  if (!user) return [];
  const supabase = await createClient();
  const { data: goals, error } = await supabase
    .from("person_goals")
    .select("person_id, every_days, created_at, person:profiles!person_goals_person_id_fkey(display_name)")
    .eq("owner_id", user.id)
    .limit(30);
  if (error) {
    console.error("[people] Objetivos:", error);
    return [];
  }
  if (!goals?.length) return [];
  const together = await plansWith(goals.map((g) => g.person_id));
  const now = new Date();
  return goals
    .map((g) => {
      const stats = personStats(together.get(g.person_id) ?? [], now);
      const status = goalDue({ everyDays: g.every_days, createdAt: g.created_at }, stats, now);
      return {
        personId: g.person_id,
        name: g.person?.display_name || "Alguien",
        due: status.due,
        daysSince: status.daysSince,
      };
    })
    .filter((g) => g.due)
    .sort((a, b) => (b.daysSince ?? 9999) - (a.daysSince ?? 9999))
    .slice(0, limit)
    .map(({ personId, name, daysSince }) => ({ personId, name, daysSince }));
}
