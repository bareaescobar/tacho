import { formatPlanDate } from "@/lib/dates";
import { formatEuros } from "@/lib/expenses";
import { MODULE_LABEL, type ModuleKey } from "@/lib/plans/templates";

import { RSVP_GROUP_LABEL, type Rsvp } from "./status";

export type EventTone = "neutral" | "good" | "alert";

const RSVP_PHRASE: Record<Rsvp, string> = {
  going: "va",
  partial: "va un rato",
  maybe: "quizá va",
  not_going: "no va",
  pending: "no ha respondido",
};

/** Texto neutro de una línea del historial del plan. */
export function describeEvent(
  type: string,
  actorName: string | null,
  payload: Record<string, unknown>,
  now: Date = new Date(),
): { text: string; tone: EventTone } {
  const who = actorName?.trim() || "Alguien";
  const to =
    typeof payload.to === "string" && payload.to in RSVP_GROUP_LABEL ? (payload.to as Rsvp) : null;
  const note = typeof payload.note === "string" && payload.note ? ` («${payload.note}»)` : "";

  switch (type) {
    case "plan_created":
      return {
        text:
          payload.from === "craving"
            ? `${who} lanzó un «Me apetece…» y se convirtió en plan`
            : `${who} ha creado el plan`,
        tone: payload.from === "craving" ? "good" : "neutral",
      };
    case "participant_dropped":
      return { text: `${who} se ha caído del plan${note}`, tone: "alert" };
    case "rsvp_changed":
      if (!to) return { text: `${who} ha cambiado su respuesta`, tone: "neutral" };
      return {
        text: `${who} ${RSVP_PHRASE[to]}${payload.substitute === true ? " (de suplente)" : ""}${note}`,
        tone: to === "going" || to === "partial" ? "good" : "neutral",
      };
    case "participant_joined":
      return { text: `${who} se ha unido al plan`, tone: "good" };
    case "plan_cancelled":
      return { text: `${who} ha cancelado el plan`, tone: "alert" };
    case "place_changed":
      return {
        text:
          typeof payload.from === "string" && payload.from
            ? `${who} ha cambiado el sitio: ahora es en ${String(payload.to ?? "")}`
            : `${who} ha fijado el sitio: ${String(payload.to ?? "")}`,
        tone: typeof payload.from === "string" && payload.from ? "alert" : "good",
      };
    case "place_added":
      return {
        text: `${who} ha propuesto un sitio: ${String(payload.name ?? "")}`,
        tone: "neutral",
      };
    case "key_info_changed":
      return {
        text:
          payload.action === "removed"
            ? `${who} ha quitado «${String(payload.label ?? "")}» de la info clave`
            : `${who} ha añadido a la info clave: ${String(payload.label ?? "")}`,
        tone: "neutral",
      };
    case "plan_reactivated":
      return { text: `${who} ha vuelto a activar el plan`, tone: "good" };
    case "plan_updated":
      return {
        text:
          payload.memory === true
            ? `${who} ha corregido el recuerdo`
            : typeof payload.to === "string"
              ? `${who} ha cambiado el título a «${payload.to}»`
              : "capacity_to" in payload
                ? payload.capacity_to
                  ? `${who} ha puesto ${String(payload.capacity_to)} plazas`
                  : `${who} ha quitado el límite de plazas`
                : `${who} ha editado el plan`,
        tone: "neutral",
      };
    case "date_fixed":
    case "time_changed": {
      const toDate = typeof payload.to === "string" ? payload.to : null;
      const when = formatPlanDate(toDate, { allDay: payload.to_all_day === true, now });
      return {
        text: toDate
          ? `${who} ha ${type === "date_fixed" ? "fijado la fecha" : "cambiado la fecha"}: ${when}`
          : `${who} ha quitado la fecha`,
        tone: type === "date_fixed" && toDate ? "good" : "alert",
      };
    }
    case "poll_created": {
      const kind =
        payload.kind === "date" ? " de fecha" : payload.kind === "place" ? " de sitio" : "";
      const q = typeof payload.question === "string" ? `: ${payload.question}` : "";
      return { text: `${who} ha abierto una votación${kind}${q}`, tone: "neutral" };
    }
    case "poll_closed":
      return {
        text:
          typeof payload.winner === "string" && payload.winner
            ? `${who} ha cerrado la votación «${String(payload.question ?? "")}»: ${payload.winner}`
            : `${who} ha cerrado la votación «${String(payload.question ?? "")}»`,
        tone: "neutral",
      };
    case "photo_added": {
      const n = typeof payload.count === "number" ? payload.count : 1;
      return {
        text: n === 1 ? `${who} ha subido una foto` : `${who} ha subido ${n} fotos`,
        tone: "neutral",
      };
    }
    case "ride_added": {
      const seats = Number(payload.seats) || 0;
      return {
        text: `${String(payload.driver ?? who)} lleva coche${typeof payload.from === "string" && payload.from ? ` desde ${payload.from}` : ""} (${seats} ${seats === 1 ? "plaza libre" : "plazas libres"})`,
        tone: "good",
      };
    }
    case "substitute_promoted":
      return {
        text: `Hay hueco: ${String(payload.name ?? "Alguien")} sube de suplente a titular`,
        tone: "good",
      };
    case "spot_opened": {
      const n = Number(payload.missing) || 1;
      return {
        text: n === 1 ? "Queda una plaza libre: falta uno" : `Quedan ${n} plazas libres`,
        tone: "alert",
      };
    }
    case "plan_done":
      return {
        text: actorName ? `${who} ha dado el plan por terminado` : "El plan ha terminado",
        tone: "good",
      };
    case "expense_added":
      return {
        text: `${who} ha apuntado un gasto: ${String(payload.description ?? "")} (${formatEuros(Number(payload.amount_cents) || 0)})`,
        tone: "neutral",
      };
    case "expense_settled":
      return {
        text: `${String(payload.from ?? "Alguien")} ha pagado ${formatEuros(Number(payload.amount_cents) || 0)} a ${String(payload.to ?? "alguien")}`,
        tone: "good",
      };
    case "raffle_done":
      return {
        text:
          payload.kind === "teams"
            ? `${who} ha hecho ${Number(payload.team_count) || 2} equipos al azar`
            : `${who} ha girado la ruleta: «${String(payload.title ?? "")}» → ${String(payload.winner ?? "alguien")}`,
        tone: "neutral",
      };
    case "module_added":
      return {
        text:
          // El bote es secreto: el del cumple no debe enterarse.
          typeof payload.module === "string" &&
          payload.module !== "gift_pot" &&
          payload.module in MODULE_LABEL
            ? `${who} ha añadido «${MODULE_LABEL[payload.module as ModuleKey]}»`
            : `${who} ha añadido algo nuevo al plan`,
        tone: "neutral",
      };
    default:
      return { text: `${who} ha actualizado el plan`, tone: "neutral" };
  }
}
