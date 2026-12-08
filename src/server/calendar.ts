import "server-only";

import type { PlanStatus, Rsvp } from "@/lib/plans/status";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";

export type CalendarPlan = {
  id: string;
  title: string;
  emoji: string | null;
  startsAt: string | null;
  allDay: boolean;
  status: PlanStatus;
  myRsvp: Rsvp;
};

/** Mis planes con fecha en el rango [from, to), y los que aún no tienen fecha. */
export async function getCalendarPlans(range: {
  from: string;
  to: string;
}): Promise<{ dated: CalendarPlan[]; undated: CalendarPlan[] }> {
  const { user } = await getSession();
  if (!user) return { dated: [], undated: [] };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_participants")
    .select("rsvp, plan:plans!inner(id, title, emoji, starts_at, all_day, status)")
    .eq("user_id", user.id)
    .or(`starts_at.is.null,and(starts_at.gte.${range.from},starts_at.lt.${range.to})`, {
      referencedTable: "plan",
    });
  if (error) {
    console.error("[calendar] planes:", error);
    throw new Error("No se pudo cargar el calendario");
  }
  const plans: CalendarPlan[] = (data ?? [])
    .filter((r) => r.plan)
    .map((r) => ({
      id: r.plan.id,
      title: r.plan.title,
      emoji: r.plan.emoji,
      startsAt: r.plan.starts_at,
      allDay: r.plan.all_day,
      status: r.plan.status as PlanStatus,
      myRsvp: r.rsvp as Rsvp,
    }));
  return {
    dated: plans.filter((p) => p.startsAt),
    // Sin fecha solo interesan los vivos.
    undated: plans.filter((p) => !p.startsAt && p.status !== "cancelled" && p.status !== "done"),
  };
}
