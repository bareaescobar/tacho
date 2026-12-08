import { z } from "zod";

import { formatPlanDate, resolveWhen } from "@/lib/dates";

/** Votaciones (PLAN.md §6.7). Sin React ni Supabase. */

export const POLL_KINDS = ["date", "place", "generic"] as const;
export type PollKind = (typeof POLL_KINDS)[number];

export const POLL_ANSWERS = ["yes", "maybe", "no"] as const;
export type PollAnswer = (typeof POLL_ANSWERS)[number];

export const POLL_ANSWER_LABEL: Record<PollAnswer, string> = {
  yes: "Sí",
  maybe: "Si hace falta",
  no: "No",
};

export const POLL_KIND_LABEL: Record<PollKind, string> = {
  date: "Fecha",
  place: "Sitio",
  generic: "Votación",
};

export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 10;

export function isPollAnswer(value: unknown): value is PollAnswer {
  return typeof value === "string" && (POLL_ANSWERS as readonly string[]).includes(value);
}

export type Tally = { yes: number; maybe: number; no: number; score: number };

/** "Sí" vale 2 y "Si hace falta" 1: gana la que más gente puede. */
export function tally(answers: readonly PollAnswer[]): Tally {
  const t = { yes: 0, maybe: 0, no: 0, score: 0 };
  for (const a of answers) t[a] += 1;
  t.score = t.yes * 2 + t.maybe;
  return t;
}

/**
 * Las mejores opciones (puede haber empate). Desempata quien tiene más "Sí"
 * y menos "No". Si nadie puede en ninguna, no hay mejor.
 */
export function bestOptionIds<T extends { id: string; answers: readonly PollAnswer[] }>(
  options: readonly T[],
): string[] {
  const scored = options.map((o) => ({ id: o.id, t: tally(o.answers) }));
  const top = Math.max(0, ...scored.map((s) => s.t.score));
  if (top === 0) return [];
  const leaders = scored.filter((s) => s.t.score === top);
  const maxYes = Math.max(...leaders.map((s) => s.t.yes));
  const byYes = leaders.filter((s) => s.t.yes === maxYes);
  const minNo = Math.min(...byYes.map((s) => s.t.no));
  return byYes.filter((s) => s.t.no === minNo).map((s) => s.id);
}

/** Texto de una opción: fecha en formato humano o su etiqueta. */
export function optionLabel(
  option: { label: string | null; starts_at: string | null; all_day: boolean },
  now?: Date,
): string {
  if (option.starts_at) return formatPlanDate(option.starts_at, { allDay: option.all_day, now });
  return option.label ?? "Opción";
}

// ---------------------------------------------------------------------------
// Formulario de crear votación
// ---------------------------------------------------------------------------

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

export type PollOptionPayload =
  { starts_at: string; all_day: boolean } | { place_id: string } | { label: string };

const questionSchema = z
  .string()
  .optional()
  .transform((v) => (v ?? "").trim().replace(/\s+/g, " "))
  .pipe(z.string().max(120, "Máximo 120 caracteres."));

const countError = `Pon entre ${POLL_MIN_OPTIONS} y ${POLL_MAX_OPTIONS} opciones.`;

export const createPollSchema = z
  .discriminatedUnion("kind", [
    z.object({
      kind: z.literal("date"),
      question: questionSchema,
      dates: z
        .array(z.object({ date: z.string(), time: z.string().optional() }))
        .transform((list) => list.filter((d) => d.date.trim() !== "")),
    }),
    z.object({
      kind: z.literal("place"),
      question: questionSchema,
      places: z.array(z.uuid()),
    }),
    z.object({
      kind: z.literal("generic"),
      question: questionSchema.pipe(z.string().min(1, "Escribe la pregunta.")),
      labels: z
        .array(z.string())
        .transform((list) => list.map((l) => l.trim().replace(/\s+/g, " ")).filter(Boolean))
        .pipe(z.array(z.string().max(80, "Opciones de 80 caracteres como mucho."))),
    }),
  ])
  .transform((v, ctx) => {
    let options: PollOptionPayload[] = [];
    if (v.kind === "date") {
      for (const d of v.dates) {
        const when = DAY_RE.test(d.date)
          ? resolveWhen({ shortcut: "date", date: d.date, time: d.time })
          : null;
        if (!when) {
          ctx.addIssue({ code: "custom", message: "Revisa las fechas.", path: ["dates"] });
          return z.NEVER;
        }
        options.push({ starts_at: when.startsAt, all_day: when.allDay });
      }
      const keys = options.map((o) => JSON.stringify(o));
      if (new Set(keys).size !== keys.length) {
        ctx.addIssue({ code: "custom", message: "Hay fechas repetidas.", path: ["dates"] });
        return z.NEVER;
      }
      options = [...options].sort((a, b) =>
        "starts_at" in a && "starts_at" in b ? a.starts_at.localeCompare(b.starts_at) : 0,
      );
    } else if (v.kind === "place") {
      options = [...new Set(v.places)].map((place_id) => ({ place_id }));
    } else {
      const seen = new Set<string>();
      for (const label of v.labels) {
        const key = label.toLocaleLowerCase("es-ES");
        if (seen.has(key)) {
          ctx.addIssue({ code: "custom", message: "Hay opciones repetidas.", path: ["labels"] });
          return z.NEVER;
        }
        seen.add(key);
        options.push({ label });
      }
    }
    if (options.length < POLL_MIN_OPTIONS || options.length > POLL_MAX_OPTIONS) {
      ctx.addIssue({ code: "custom", message: countError, path: ["options"] });
      return z.NEVER;
    }
    return { kind: v.kind as PollKind, question: v.question || null, options };
  });

export type CreatePollValues = z.output<typeof createPollSchema>;
