import { z } from "zod";

import { inMadrid } from "@/lib/dates";

/**
 * Diario privado (PLAN.md §6.12): valoración con 5 caras, etiquetas y nota.
 * Solo lo ve su dueño.
 */

export const RATING_FACES = [
  { value: 1, emoji: "😣", label: "Fatal" },
  { value: 2, emoji: "🙁", label: "Regular" },
  { value: 3, emoji: "😐", label: "Normal" },
  { value: 4, emoji: "🙂", label: "Bien" },
  { value: 5, emoji: "😍", label: "Genial" },
] as const;

export const REVIEW_TAGS = [
  { key: "risas", emoji: "😂", label: "Risas" },
  { key: "buena_conversacion", emoji: "💬", label: "Buena conversación" },
  { key: "desconecte", emoji: "🌴", label: "Desconecté" },
  { key: "me_cargo", emoji: "🔋", label: "Me cargó las pilas" },
  { key: "cansado", emoji: "😮‍💨", label: "Me dejó cansado" },
] as const;

export type ReviewTag = (typeof REVIEW_TAGS)[number]["key"];
const TAG_KEYS = REVIEW_TAGS.map((t) => t.key) as [ReviewTag, ...ReviewTag[]];

export function ratingFace(rating: number | null | undefined) {
  return RATING_FACES.find((f) => f.value === rating) ?? null;
}

export const reviewSchema = z.object({
  rating: z.number().int().min(1, "Elige una cara.").max(5),
  tags: z
    .array(z.enum(TAG_KEYS))
    .max(TAG_KEYS.length)
    .transform((t) => [...new Set(t)]),
  note: z
    .string()
    .optional()
    .transform((v) => (v ?? "").trim())
    .pipe(z.string().max(1000, "La nota es demasiado larga (máximo 1000).")),
});
export type ReviewInput = z.input<typeof reviewSchema>;

const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

/** Agrupa por mes (hora de Madrid), del más reciente al más antiguo. */
export function groupByMonth<T extends { startsAt: string | null }>(
  entries: T[],
): { key: string; label: string; entries: T[] }[] {
  const sorted = [...entries].sort((a, b) => (b.startsAt ?? "").localeCompare(a.startsAt ?? ""));
  const groups: { key: string; label: string; entries: T[] }[] = [];
  for (const e of sorted) {
    let key = "sin-fecha";
    let label = "Sin fecha";
    if (e.startsAt) {
      const d = inMadrid(new Date(e.startsAt));
      key = `${d.getFullYear()}-${d.getMonth()}`;
      label = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    }
    const last = groups.at(-1);
    if (last?.key === key) last.entries.push(e);
    else groups.push({ key, label, entries: [e] });
  }
  return groups;
}
