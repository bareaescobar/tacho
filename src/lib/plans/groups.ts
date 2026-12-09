import { addDays, endOfWeek, format } from "date-fns";

import { inMadrid, madridDateKey } from "@/lib/dates";

/**
 * Planes en la lista: «Te toca responder» primero y luego por cercanía
 * (Hoy, Esta semana, Más adelante, Sin fecha). Lógica pura.
 */

export type PlanGroupKey = "today" | "week" | "later" | "undated";

export const PLAN_GROUP_TITLES: Record<PlanGroupKey, string> = {
  today: "Hoy",
  week: "Esta semana",
  later: "Más adelante",
  undated: "Sin fecha",
};

type Groupable = { plan: { id: string; starts_at: string | null } };

export function planGroupKey(startsAt: string | null, now: Date = new Date()): PlanGroupKey {
  if (!startsAt) return "undated";
  const day = madridDateKey(startsAt);
  const today = madridDateKey(now);
  if (day <= today) return "today";
  // Semana de lunes a domingo, en Madrid.
  const sunday = format(endOfWeek(inMadrid(now), { weekStartsOn: 1 }), "yyyy-MM-dd");
  // El domingo por la tarde, «esta semana» ya no dice nada: pasa a mañana.
  const weekEnd = sunday === today ? madridDateKey(addDays(now, 1)) : sunday;
  return day <= weekEnd ? "week" : "later";
}

/** Agrupa (sin repetir los que ya salen en «Te toca responder»), en orden. */
export function groupPlans<T extends Groupable>(
  plans: T[],
  exclude: ReadonlySet<string> = new Set(),
  now: Date = new Date(),
): { key: PlanGroupKey; title: string; plans: T[] }[] {
  const order: PlanGroupKey[] = ["today", "week", "later", "undated"];
  const by = new Map<PlanGroupKey, T[]>(order.map((k) => [k, []]));
  for (const p of plans) {
    if (exclude.has(p.plan.id)) continue;
    by.get(planGroupKey(p.plan.starts_at, now))!.push(p);
  }
  return order
    .filter((k) => by.get(k)!.length > 0)
    .map((k) => ({ key: k, title: PLAN_GROUP_TITLES[k], plans: by.get(k)! }));
}

/** Vista de Planes que se recuerda en el dispositivo. */
export type PlansView = "lista" | "calendario";
export function toPlansView(value: unknown): PlansView | null {
  return value === "lista" || value === "calendario" ? value : null;
}
