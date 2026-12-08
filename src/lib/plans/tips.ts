import { differenceInCalendarDays } from "date-fns";

import { inMadrid } from "@/lib/dates";

import type { PlanStatus } from "./status";

export type PlanTipKey = "tipPlanToday" | "tipPlanSoon" | "tipPlanUndecided" | "tipPlanNoPlace";

/**
 * Qué le dice Tacho en la cabecera de un plan abierto. Lo más urgente primero:
 * que es hoy, que falta la fecha, que falta el sitio o que queda poco.
 */
export function planTipKey(
  plan: { status: PlanStatus; startsAt: string | null; hasPlace: boolean },
  now: Date = new Date(),
): PlanTipKey | null {
  if (plan.status === "cancelled" || plan.status === "done") return null;
  if (!plan.startsAt) return "tipPlanUndecided";
  const days = differenceInCalendarDays(inMadrid(plan.startsAt), inMadrid(now));
  if (days < 0) return null;
  if (days === 0) return "tipPlanToday";
  if (!plan.hasPlace) return "tipPlanNoPlace";
  if (days <= 3) return "tipPlanSoon";
  return null;
}
