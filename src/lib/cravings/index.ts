import { format } from "date-fns";
import { z } from "zod";

import { inMadrid, resolveWhen } from "@/lib/dates";

/**
 * "Me apetece…" (PLAN.md §6.15): plan espontáneo lanzado a una cuadrilla.
 * Si se apuntan al menos CRAVING_MIN_PEOPLE (contando a quien lo propone),
 * se convierte en un plan confirmado. Caduca una hora después de la hora
 * propuesta. Misma regla que join_craving en SQL.
 */

export const CRAVING_MIN_PEOPLE = 2;
/** Minutos que sigue abierto después de la hora propuesta. */
export const CRAVING_GRACE_MINUTES = 60;
/** Como mucho, para dentro de 12 horas. */
export const CRAVING_MAX_HOURS_AHEAD = 12;

export const CRAVING_SUGGESTIONS = [
  { emoji: "🍺", what: "una caña" },
  { emoji: "☕", what: "un café" },
  { emoji: "🍽️", what: "comer fuera" },
  { emoji: "🚶", what: "dar un paseo" },
  { emoji: "🎾", what: "un pádel" },
  { emoji: "🎬", what: "ir al cine" },
] as const;

export const cravingSchema = z.object({
  emoji: z.string().trim().max(16).optional().default("🍺"),
  what: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(2, "¿Qué te apetece?").max(60, "Máximo 60 caracteres.")),
  where: z
    .string()
    .optional()
    .transform((v) => (v ?? "").trim().replace(/\s+/g, " "))
    .pipe(z.string().max(60, "Máximo 60 caracteres.")),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Elige una hora."),
  /** Opcional: también se puede lanzar solo a gente suelta (o por enlace). */
  crewId: z
    .string()
    .optional()
    .transform((v) => (v ? v : null))
    .pipe(z.uuid().nullable()),
});
export type CravingInput = z.input<typeof cravingSchema>;

/** "Ya" (dentro de ~30 min) y las próximas horas en punto. */
export function cravingTimeOptions(now: Date = new Date(), count = 5): string[] {
  const local = inMadrid(now);
  const minutes = local.getHours() * 60 + local.getMinutes() + 30;
  const soon = Math.ceil(minutes / 15) * 15;
  const out: string[] = [];
  if (soon < 24 * 60) out.push(hhmm(soon));
  for (let h = Math.floor(soon / 60) + 1; out.length < count && h < 24; h++) out.push(hhmm(h * 60));
  return out;
}

function hhmm(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** Hora "HH:mm" de hoy en Madrid; si ya pasó hace rato, se entiende mañana. */
export function resolveCravingTime(time: string, now: Date = new Date()): Date | null {
  const today = resolveWhen({ shortcut: "today", time }, now);
  if (!today) return null;
  let at = new Date(today.startsAt);
  if (at.getTime() < now.getTime() - 15 * 60_000) {
    const tomorrow = resolveWhen({ shortcut: "tomorrow", time }, now);
    if (!tomorrow) return null;
    at = new Date(tomorrow.startsAt);
  }
  if (at.getTime() - now.getTime() > CRAVING_MAX_HOURS_AHEAD * 3_600_000) return null;
  return at;
}

export function cravingExpiresAt(startsAt: Date): Date {
  return new Date(startsAt.getTime() + CRAVING_GRACE_MINUTES * 60_000);
}

export function isCravingActive(c: { expiresAt: string; cancelled?: boolean }, now = new Date()) {
  return !c.cancelled && new Date(c.expiresAt).getTime() > now.getTime();
}

/** ¿Pasa a plan con esta gente apuntada (contando a quien lo propone)? */
export function becomesPlan(people: number): boolean {
  return people >= CRAVING_MIN_PEOPLE;
}

/** "🍺 Me apetece una caña hoy sobre las 14:00 por el centro". */
export function cravingText(
  c: { emoji?: string | null; what: string; where?: string | null; startsAt: string },
  now: Date = new Date(),
): string {
  const at = inMadrid(c.startsAt);
  const day = format(at, "yyyy-MM-dd") === format(inMadrid(now), "yyyy-MM-dd") ? "hoy" : "mañana";
  const where = c.where ? ` por ${c.where}` : "";
  return `${c.emoji || "✨"} Me apetece ${c.what} ${day} sobre las ${format(at, "HH:mm")}${where}`;
}

/** Título del plan en que se convierte ("Una caña", "Dar un paseo"). */
export function cravingPlanTitle(what: string): string {
  const t = what.trim();
  return (t.charAt(0).toLocaleUpperCase("es-ES") + t.slice(1)).slice(0, 80);
}
