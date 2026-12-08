import { differenceInCalendarDays, format, subYears } from "date-fns";

import { inMadrid } from "@/lib/dates";

/**
 * Personas (PLAN.md §6.13, H17): ficha privada, frecuencia deseada y
 * "Hace un año…". Lógica pura.
 */

export type SharedPlan = {
  id: string;
  title: string;
  emoji: string | null;
  templateKey: string | null;
  startsAt: string | null;
  status: string;
  /** Mi valoración privada (1–5), si la hay. */
  myRating: number | null;
};

export type PersonStats = {
  thisYear: number;
  total: number;
  last: SharedPlan | null;
  next: SharedPlan | null;
  types: { key: string; count: number }[];
  /** Media de MIS valoraciones de esos planes (1 decimal). */
  avgRating: number | null;
};

const ts = (p: SharedPlan) => (p.startsAt ? new Date(p.startsAt).getTime() : 0);

export function personStats(plans: readonly SharedPlan[], now: Date = new Date()): PersonStats {
  const valid = plans.filter((p) => p.status !== "cancelled" && p.startsAt);
  const past = valid.filter((p) => ts(p) <= now.getTime()).sort((a, b) => ts(b) - ts(a));
  const future = valid.filter((p) => ts(p) > now.getTime()).sort((a, b) => ts(a) - ts(b));
  const year = format(inMadrid(now), "yyyy");
  const thisYear = past.filter((p) => format(inMadrid(p.startsAt!), "yyyy") === year).length;
  const counts = new Map<string, number>();
  for (const p of past) {
    const key = p.templateKey ?? "quick";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const ratings = past.map((p) => p.myRating).filter((r): r is number => typeof r === "number");
  return {
    thisYear,
    total: past.length,
    last: past[0] ?? null,
    next: future[0] ?? null,
    types: [...counts].map(([key, count]) => ({ key, count })).sort((a, b) => b.count - a.count),
    avgRating: ratings.length
      ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
      : null,
  };
}

/** Opciones de "Quiero ver a X cada…". */
export const GOAL_OPTIONS = [
  { days: 7, label: "cada semana" },
  { days: 14, label: "cada 2 semanas" },
  { days: 30, label: "cada mes" },
  { days: 60, label: "cada 2 meses" },
  { days: 90, label: "cada 3 meses" },
] as const;

export function isGoalDays(value: unknown): value is (typeof GOAL_OPTIONS)[number]["days"] {
  return GOAL_OPTIONS.some((o) => o.days === value);
}

export function goalLabel(days: number): string {
  return GOAL_OPTIONS.find((o) => o.days === days)?.label ?? `cada ${days} días`;
}

/**
 * ¿Toca ver a esta persona? Solo si no hay plan próximo con ella y ya ha
 * pasado el plazo desde el último (o nunca hemos quedado).
 */
export function goalDue(
  goal: { everyDays: number; createdAt: string },
  stats: Pick<PersonStats, "last" | "next">,
  now: Date = new Date(),
): { due: boolean; daysSince: number | null } {
  if (stats.next) return { due: false, daysSince: daysSinceLast(stats, now) };
  const since = daysSinceLast(stats, now);
  const reference = since ?? differenceInCalendarDays(inMadrid(now), inMadrid(goal.createdAt));
  return { due: reference >= goal.everyDays, daysSince: since };
}

function daysSinceLast(stats: Pick<PersonStats, "last">, now: Date): number | null {
  return stats.last?.startsAt
    ? differenceInCalendarDays(inMadrid(now), inMadrid(stats.last.startsAt))
    : null;
}

/** "una semana", "un mes", "3 meses"… para "Hace …". */
export function agoLabel(days: number): string {
  if (days < 7) return days <= 1 ? "un día" : `${days} días`;
  if (days < 30) {
    const w = Math.round(days / 7);
    return w === 1 ? "una semana" : `${w} semanas`;
  }
  if (days < 365) {
    const m = Math.round(days / 30);
    return m === 1 ? "un mes" : `${m} meses`;
  }
  const y = Math.round(days / 365);
  return y === 1 ? "un año" : `${y} años`;
}

/** "Hace un año…": planes de hace un año (± `window` días). */
export function aYearAgo<T extends { startsAt: string | null }>(
  plans: readonly T[],
  now: Date = new Date(),
  window = 3,
): T[] {
  const target = subYears(inMadrid(now), 1);
  return plans.filter(
    (p) =>
      p.startsAt &&
      Math.abs(differenceInCalendarDays(inMadrid(p.startsAt), target)) <= window,
  );
}
