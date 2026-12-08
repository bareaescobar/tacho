/** Estados del plan y de la asistencia (PLAN.md §3 y §6.6). Sin React ni Supabase. */

export const PLAN_STATUSES = [
  "draft",
  "proposed",
  "confirmed",
  "ongoing",
  "done",
  "cancelled",
] as const;
export type PlanStatus = (typeof PLAN_STATUSES)[number];

export const RSVP_VALUES = ["pending", "going", "partial", "maybe", "not_going"] as const;
export type Rsvp = (typeof RSVP_VALUES)[number];
export type RsvpAnswer = Exclude<Rsvp, "pending">;

export const PLAN_STATUS_LABEL: Record<PlanStatus, string> = {
  draft: "Fecha por decidir",
  proposed: "Votando",
  confirmed: "Confirmado",
  ongoing: "En curso",
  done: "Terminado",
  cancelled: "Cancelado",
};

/** Etiquetas de los botones de respuesta (neutras) y de los grupos de asistencia. */
export const RSVP_ACTION_LABEL: Record<RsvpAnswer, string> = {
  going: "Voy",
  partial: "Voy un rato",
  maybe: "Quizá",
  not_going: "No voy",
};

export const RSVP_GROUP_LABEL: Record<Rsvp, string> = {
  going: "Van",
  partial: "Un rato",
  maybe: "Quizá",
  not_going: "No van",
  pending: "Sin responder",
};

/** Estado de una sola persona. */
export const RSVP_PERSON_LABEL: Record<Rsvp, string> = {
  going: "Va",
  partial: "Va un rato",
  maybe: "Quizá",
  not_going: "No va",
  pending: "Sin responder",
};

export const RSVP_GROUP_ORDER: readonly Rsvp[] = [
  "going",
  "partial",
  "maybe",
  "not_going",
  "pending",
];

export function isRsvpAnswer(value: unknown): value is RsvpAnswer {
  return value === "going" || value === "partial" || value === "maybe" || value === "not_going";
}

/** Sin votaciones (llegan en H5): con fecha el plan nace confirmado; sin fecha, en borrador. */
export function initialPlanStatus(startsAt: string | null): PlanStatus {
  return startsAt ? "confirmed" : "draft";
}

const ATTENDING: readonly Rsvp[] = ["going", "partial"];

export function isAttending(rsvp: Rsvp): boolean {
  return ATTENDING.includes(rsvp);
}

/**
 * Caída (§6.6): pasar de "voy"/"voy un rato" a "no voy"/"quizá" con el plan confirmado.
 * Debe coincidir con la función SQL `respond_to_plan`.
 */
export function isDrop(previous: Rsvp, next: Rsvp, status: PlanStatus): boolean {
  return (
    status === "confirmed" && isAttending(previous) && (next === "not_going" || next === "maybe")
  );
}

/** Un plan admite respuestas mientras no esté cancelado ni terminado. */
export function acceptsResponses(status: PlanStatus): boolean {
  return status !== "cancelled" && status !== "done";
}

export function groupByRsvp<T extends { rsvp: Rsvp }>(items: readonly T[]): Record<Rsvp, T[]> {
  const groups: Record<Rsvp, T[]> = {
    going: [],
    partial: [],
    maybe: [],
    not_going: [],
    pending: [],
  };
  for (const item of items) groups[item.rsvp].push(item);
  return groups;
}

/** "3 van · 1 quizá" para las tarjetas. */
export function attendanceSummary(items: readonly { rsvp: Rsvp }[]): string {
  const g = groupByRsvp(items);
  const going = g.going.length + g.partial.length;
  const parts = [`${going} ${going === 1 ? "va" : "van"}`];
  if (g.maybe.length) parts.push(`${g.maybe.length} quizá`);
  if (g.pending.length) parts.push(`${g.pending.length} sin responder`);
  return parts.join(" · ");
}

/** ¿Ya ha empezado? (para cerrarlo a mano o valorarlo). */
export function hasStarted(
  startsAt: string | null,
  status: PlanStatus,
  now: Date = new Date(),
): boolean {
  if (status === "cancelled" || !startsAt) return false;
  return status === "done" || new Date(startsAt).getTime() <= now.getTime();
}
