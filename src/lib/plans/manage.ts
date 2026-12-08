import { format } from "date-fns";

import { inMadrid } from "@/lib/dates";

import type { PlanStatus } from "./status";

/** Evento al cambiar la fecha (igual que en la RPC update_plan). */
export function dateChangeEvent(
  before: { startsAt: string | null; allDay: boolean },
  after: { startsAt: string | null; allDay: boolean },
): "date_fixed" | "time_changed" | null {
  const same =
    (before.startsAt === after.startsAt ||
      (before.startsAt !== null &&
        after.startsAt !== null &&
        new Date(before.startsAt).getTime() === new Date(after.startsAt).getTime())) &&
    before.allDay === after.allDay;
  if (same) return null;
  return before.startsAt === null && after.startsAt !== null ? "date_fixed" : "time_changed";
}

/** Estado tras editar la fecha (igual que en la RPC update_plan). */
export function statusAfterDateChange(status: PlanStatus, startsAt: string | null): PlanStatus {
  if (startsAt === null && status === "confirmed") return "draft";
  if (startsAt !== null && status === "draft") return "confirmed";
  return status;
}

/** Valores para precargar el formulario de editar. */
export function whenFieldsFromPlan(plan: { starts_at: string | null; all_day: boolean }): {
  when: "date" | "undecided";
  date: string;
  time: string;
} {
  if (!plan.starts_at) return { when: "undecided", date: "", time: "" };
  const d = inMadrid(plan.starts_at);
  return {
    when: "date",
    date: format(d, "yyyy-MM-dd"),
    time: plan.all_day ? "" : format(d, "HH:mm"),
  };
}

/** Quién puede hacer qué en un plan. */
export function planPermissions(
  role: "organizer" | "co_organizer" | "guest" | null,
  isCreator: boolean,
  status: PlanStatus,
) {
  const organizer = role === "organizer" || role === "co_organizer";
  const closed = status === "cancelled" || status === "done";
  return {
    canEdit: organizer && !closed,
    canCancel: organizer && !closed,
    canReactivate: organizer && status === "cancelled",
    canDelete: isCreator,
    /** Un plan terminado se puede corregir desde el diario (título, sitio, asistentes). */
    canEditMemory: organizer && status === "done",
  };
}
