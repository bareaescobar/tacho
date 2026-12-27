import "server-only";

import {
  crewRecap,
  recapPlans,
  yearRecap,
  type CrewRecap,
  type RecapDrop,
  type RecapPlan,
  type YearRecap,
} from "@/lib/recap";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";
import { getMyCrews, type CrewView } from "@/server/crews";

export type RecapData = {
  me: YearRecap;
  crews: (CrewRecap & {
    name: string;
    emoji: string | null;
    amAdmin: boolean;
    plantonAward: boolean;
  })[];
};

/** Resumen del año del usuario y de sus cuadrillas. Solo con lo que RLS deja ver. */
export async function getRecap(year: number, now: Date = new Date()): Promise<RecapData | null> {
  const { user } = await getSession();
  if (!user) return null;
  const supabase = await createClient();
  // Un margen de un día por la zona horaria; el año exacto lo decide la lógica pura.
  const from = new Date(Date.UTC(year, 0, 1) - 86_400_000).toISOString();
  const to = new Date(Date.UTC(year + 1, 0, 1) + 86_400_000).toISOString();

  const { data: mine, error } = await supabase
    .from("plan_participants")
    .select(
      "rsvp, plan:plans!inner(id, title, emoji, starts_at, status, crew_id, created_by, places:plan_places(name, is_official), parts:plan_participants(id, user_id, guest_name, rsvp, profile:profiles(display_name)))",
    )
    .eq("user_id", user.id)
    .gte("plan.starts_at", from)
    .lt("plan.starts_at", to)
    .limit(1000);
  if (error) {
    console.error("[recap] Planes:", error);
    throw new Error("No se pudo cargar el resumen");
  }

  const plans: RecapPlan[] = (mine ?? []).flatMap((r) => {
    const p = r.plan;
    if (!p?.starts_at) return [];
    return [
      {
        id: p.id,
        title: p.title,
        emoji: p.emoji,
        startsAt: p.starts_at,
        status: p.status,
        place: p.places.find((x) => x.is_official)?.name ?? null,
        crewId: p.crew_id,
        organizedByMe: p.created_by === user.id,
        myRsvp: r.rsvp,
        attendees: p.parts
          .filter((x) => x.rsvp === "going" || x.rsvp === "partial")
          .map((x) => ({
            key: x.user_id ?? `guest:${x.id}`,
            name: x.profile?.display_name || x.guest_name || "Alguien",
            isMe: x.user_id === user.id,
          })),
      },
    ];
  });
  const ids = plans.map((p) => p.id);

  const [photos, reviews, drops, crews] = await Promise.all([
    ids.length
      ? supabase
          .from("plan_photos")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .in("plan_id", ids)
      : null,
    ids.length ? supabase.from("plan_reviews").select("plan_id, rating").in("plan_id", ids) : null,
    ids.length
      ? supabase
          .from("plan_events")
          .select("plan_id, actor_id, actor:profiles(display_name)")
          .eq("type", "participant_dropped")
          .in("plan_id", ids)
      : null,
    getMyCrews(),
  ]);
  if (photos?.error) console.error("[recap] Fotos:", photos.error);
  if (reviews?.error) console.error("[recap] Valoraciones:", reviews.error);
  if (drops?.error) console.error("[recap] Caídas:", drops.error);

  const dropList: RecapDrop[] = (drops?.data ?? []).flatMap((d) =>
    d.actor_id
      ? [{ planId: d.plan_id, personKey: d.actor_id, name: d.actor?.display_name || "Alguien" }]
      : [],
  );
  const counted = new Set(recapPlans(plans, year, now).map((p) => p.id));
  const me = yearRecap({
    plans,
    year,
    now,
    photos: photos?.count ?? 0,
    // plan_reviews: RLS deja leer solo las mías.
    ratings: (reviews?.data ?? []).filter((r) => counted.has(r.plan_id)).map((r) => r.rating),
    myDrops: dropList.filter((d) => d.personKey === user.id).length,
  });

  return {
    me,
    crews: crews
      .map((c: CrewView) => ({
        ...crewRecap({
          crewId: c.id,
          plans,
          drops: dropList,
          year,
          now,
          plantonEnabled: c.plantonAward,
        }),
        name: c.name,
        emoji: c.emoji,
        amAdmin: c.amAdmin,
        plantonAward: c.plantonAward,
      }))
      .filter((c) => c.total > 0 || c.amAdmin),
  };
}
