import { formatPlanDate } from "@/lib/dates";
import type { Rsvp } from "@/lib/plans/status";

/**
 * Avisos push (PLAN.md §6.14): a quién avisar y con qué texto.
 * Sin React ni Supabase; lo usa el servidor de envío.
 */

export const PUSH_EVENT_TYPES = [
  "invite",
  "participant_dropped",
  "place_changed",
  "time_changed",
  "date_fixed",
  "reminder_24h",
  "reminder_2h",
  "plan_done",
  "substitute_promoted",
] as const;
export type PushEventType = (typeof PUSH_EVENT_TYPES)[number];

export type PushEvent = {
  type: PushEventType;
  plan_id: string;
  actor_id: string | null;
  payload: Record<string, unknown>;
};

export type PushPrefs = {
  user_id: string;
  invites: boolean;
  drops: boolean;
  changes: boolean;
  reminders: boolean;
  after_plan?: boolean;
  /** Cuándo recordar: el día antes, 2 h antes o los dos (por defecto). */
  reminder_when?: "both" | "day_before" | "two_hours";
};

export type PushContext = {
  plan: {
    id: string;
    title: string;
    emoji: string | null;
    status: string;
    starts_at: string | null;
    all_day: boolean;
    place: string | null;
  };
  participants: { user_id: string; name: string; rsvp: Rsvp; role: string }[];
  prefs: PushPrefs[];
};

export type PushMessage = {
  title: string;
  body: string;
  url: string;
  tag: string;
  /** Caídas: que no desaparezca sola. */
  urgent?: boolean;
};

export type PushDelivery = { userId: string; message: PushMessage };

type PrefKey = "invites" | "drops" | "changes" | "reminders" | "after_plan";

const PREF_FOR: Record<PushEventType, PrefKey> = {
  invite: "invites",
  participant_dropped: "drops",
  place_changed: "changes",
  time_changed: "changes",
  date_fixed: "changes",
  reminder_24h: "reminders",
  reminder_2h: "reminders",
  plan_done: "after_plan",
  substitute_promoted: "changes",
};

export function isPushEvent(value: unknown): value is PushEvent {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.type === "string" &&
    (PUSH_EVENT_TYPES as readonly string[]).includes(v.type) &&
    typeof v.plan_id === "string" &&
    (v.actor_id === null || typeof v.actor_id === "string") &&
    (v.payload === undefined || (typeof v.payload === "object" && v.payload !== null))
  );
}

const attending = (rsvp: Rsvp) => rsvp === "going" || rsvp === "partial";

/** Avisos a enviar por un evento, ya filtrados por las preferencias de cada uno. */
export function planPushes(
  event: PushEvent,
  ctx: PushContext,
  now: Date = new Date(),
): PushDelivery[] {
  const { plan, participants } = ctx;
  if (plan.status === "cancelled") return [];
  if (plan.status === "done" && event.type !== "plan_done") return [];

  const payload = event.payload ?? {};
  const actorName =
    participants.find((p) => p.user_id === event.actor_id)?.name ??
    (typeof payload.name === "string" ? payload.name : "Alguien");
  const emoji = plan.emoji ?? "✨";
  const when = formatPlanDate(plan.starts_at, { allDay: plan.all_day, now });
  const where = plan.place ? ` · ${plan.place}` : "";
  const url = `/plan/${plan.id}`;
  const tag = `${plan.id}:${event.type}`;
  const others = participants.filter((p) => p.user_id !== event.actor_id);

  let out: PushDelivery[] = [];
  const to = (list: typeof participants, message: PushMessage) =>
    list.map((p) => ({ userId: p.user_id, message }));

  switch (event.type) {
    case "invite": {
      const invited = participants.filter((p) => p.user_id === payload.user_id);
      out = to(invited, {
        title: `${emoji} ${actorName} te invita: ${plan.title}`,
        body: `${when}${where}. ¿Te apuntas?`,
        url,
        tag,
      });
      break;
    }
    case "participant_dropped":
      out = to(
        others.filter((p) => p.role !== "guest" || attending(p.rsvp)),
        {
          title: `😢 ${actorName} se ha caído del plan`,
          body: `${emoji} ${plan.title} · ${when}`,
          url,
          tag: `${tag}:${event.actor_id}`,
          urgent: true,
        },
      );
      break;
    case "substitute_promoted":
      out = to(
        participants.filter((p) => p.user_id === payload.user_id),
        {
          title: `${emoji} ¡Hay hueco! Ya estás dentro`,
          body: `${plan.title} · ${when}. Pasas de suplente a titular.`,
          url,
          tag,
        },
      );
      break;
    case "place_changed":
      // La primera vez que se fija el sitio no es un cambio.
      if (typeof payload.from !== "string" || !payload.from) return [];
      out = to(
        others.filter((p) => p.rsvp !== "not_going"),
        {
          title: `📍 Cambio de sitio: ahora es en ${String(payload.to ?? plan.place ?? "")}`,
          body: `${emoji} ${plan.title} · ${when}`,
          url,
          tag,
        },
      );
      break;
    case "time_changed":
      out = to(
        others.filter((p) => p.rsvp !== "not_going"),
        {
          title: `🕐 Cambio de hora: ${when}`,
          body: `${emoji} ${plan.title}${where}`,
          url,
          tag,
        },
      );
      break;
    case "date_fixed":
      out = to(others, {
        title: `📅 Fecha fijada: ${when}`,
        body: `${emoji} ${plan.title}${where}`,
        url,
        tag,
      });
      break;
    case "reminder_24h":
      out = [
        ...to(
          participants.filter((p) => attending(p.rsvp)),
          {
            title: `${emoji} ${plan.all_day ? "Mañana" : when}: ${plan.title}`,
            body: plan.place ? `Recuerda: ${plan.place}` : "Recuerda que tienes plan.",
            url,
            tag,
          },
        ),
        ...to(
          participants.filter((p) => p.rsvp === "pending"),
          {
            title: `${emoji} ¿Vas a ${plan.title}?`,
            body: `Es ${when.toLocaleLowerCase("es-ES")}. Responde con un toque.`,
            url,
            tag,
          },
        ),
      ];
      break;
    case "reminder_2h":
      out = to(
        participants.filter((p) => attending(p.rsvp)),
        {
          title: `${emoji} ${plan.title} en 2 horas`,
          body: plan.place ? `Te esperan en ${plan.place}.` : "¡Que no se te pase!",
          url,
          tag,
        },
      );
      break;
    case "plan_done":
      // Solo a quienes fueron (PLAN.md §6.14).
      out = to(
        participants.filter((p) => attending(p.rsvp)),
        {
          title: `¿Qué tal fue ${plan.title}? 📸`,
          body: "Sube alguna foto y apunta cómo fue en tu diario.",
          url,
          tag,
        },
      );
      break;
  }

  const prefKey = PREF_FOR[event.type];
  const prefs = new Map(ctx.prefs.map((p) => [p.user_id, p]));
  return out.filter((d) => {
    const p = prefs.get(d.userId);
    if (!(p?.[prefKey] ?? true)) return false;
    const when = p?.reminder_when ?? "both";
    if (event.type === "reminder_24h") return when !== "two_hours";
    if (event.type === "reminder_2h") return when !== "day_before";
    return true;
  });
}
