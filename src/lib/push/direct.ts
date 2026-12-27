import type { PushMessage, PushPrefs } from "@/lib/push";

/**
 * Avisos a personas concretas que no dependen de un plan: te meten en una
 * cuadrilla, o sale el sorteo del amigo invisible. El texto sale de aquí;
 * la base de datos solo manda los datos.
 */
export const DIRECT_PUSH_TYPES = ["crew_added", "santa_drawn"] as const;
export type DirectPushType = (typeof DIRECT_PUSH_TYPES)[number];

export type DirectPushEvent = {
  type: DirectPushType;
  user_ids: string[];
  payload: Record<string, unknown>;
};

export type DirectPushContext = { prefs: PushPrefs[] };

const str = (v: unknown, fallback = ""): string => (typeof v === "string" && v ? v : fallback);

export function isDirectPushEvent(value: unknown): value is DirectPushEvent {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.type === "string" &&
    (DIRECT_PUSH_TYPES as readonly string[]).includes(v.type) &&
    Array.isArray(v.user_ids) &&
    v.user_ids.every((u) => typeof u === "string") &&
    typeof v.payload === "object" &&
    v.payload !== null
  );
}

export function directPushMessage(event: DirectPushEvent): PushMessage {
  const p = event.payload;
  switch (event.type) {
    case "crew_added": {
      const emoji = str(p.crew_emoji, "👥");
      return {
        title: `${emoji} ${str(p.actor_name, "Alguien")} te ha metido en «${str(p.crew_name)}»`,
        body: "Ya puedes montar planes con la cuadrilla.",
        url: `/personas/cuadrilla/${str(p.crew_id)}`,
        tag: `crew:${str(p.crew_id)}`,
      };
    }
    case "santa_drawn":
      return {
        title: `🎁 ¡Ya está el sorteo de «${str(p.title, "Amigo invisible")}»!`,
        body: "Entra a ver a quién te toca. Es secreto: solo lo ves tú.",
        url: `/plan/${str(p.santa_id)}#amigo-invisible`,
        tag: `santa:${str(p.santa_id)}`,
      };
  }
}

/** A quién va, respetando «Invitaciones» en las preferencias (por defecto, sí). */
export function directPushRecipients(event: DirectPushEvent, ctx: DirectPushContext): string[] {
  const prefs = new Map(ctx.prefs.map((p) => [p.user_id, p]));
  return [...new Set(event.user_ids)].filter((u) => prefs.get(u)?.invites ?? true);
}
