import { z } from "zod";

/** "Quién trae qué" (PLAN.md §6.8). Sin React ni Supabase. */

export const BRING_CATEGORIES = ["bebida", "comida", "hielo", "utensilios", "otros"] as const;
export type BringCategory = (typeof BRING_CATEGORIES)[number];

export const BRING_CATEGORY_LABEL: Record<BringCategory, string> = {
  bebida: "Bebida",
  comida: "Comida",
  hielo: "Hielo",
  utensilios: "Utensilios",
  otros: "Otros",
};

export const BRING_CATEGORY_EMOJI: Record<BringCategory, string> = {
  bebida: "🥤",
  comida: "🍞",
  hielo: "🧊",
  utensilios: "🍴",
  otros: "📦",
};

export type BringSuggestion = { name: string; quantity?: string; category: BringCategory };

export const BRING_MAX_ITEMS = 100;

const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es-ES")
    .trim()
    .replace(/\s+/g, " ");

const CATEGORY_WORDS: [BringCategory, RegExp][] = [
  ["hielo", /\bhielos?\b/],
  [
    "bebida",
    /\b(bebidas?|cervezas?|birras?|refrescos?|vinos?|tintos?|aguas?|zumos?|cocacola|coca-cola|fanta|tonica|ginebra|ron|whisky|cava|sangria|rebujito|manzanilla|botell)/,
  ],
  [
    "utensilios",
    /\b(platos?|vasos?|servilletas?|cubiertos?|tenedor|cuchill|cucharas?|carbon|pastillas|mechero|cerillas|bolsas?|papel|manteles?|abridor|sacacorchos|nevera|pinzas|parrilla|velas?)\b/,
  ],
  [
    "comida",
    /\b(pan|patatas|carnes?|chorizos?|morcilla|pinchitos?|hamburguesas?|salchichas?|queso|jamon|ensaladas?|frutas?|tarta|postres?|aceitunas?|picos|regana|frutos secos|tortilla|pollo|verduras?|salsas?|snacks?|chuches|helado)/,
  ],
];

/** Categoría probable a partir del nombre ("Cerveza" → bebida). */
export function guessCategory(name: string): BringCategory {
  const n = normalize(name);
  return CATEGORY_WORDS.find(([, re]) => re.test(n))?.[0] ?? "otros";
}

/** Sugerencias que aún no están en la lista (sin distinguir mayúsculas ni tildes). */
export function pendingSuggestions(
  suggestions: readonly BringSuggestion[],
  existingNames: readonly string[],
): BringSuggestion[] {
  const have = new Set(existingNames.map(normalize));
  return suggestions.filter((s) => !have.has(normalize(s.name)));
}

export type BringSummary = { total: number; taken: number; unassigned: number; done: number };

export function summarize(
  items: readonly { assignedParticipantId: string | null; isDone: boolean }[],
): BringSummary {
  const taken = items.filter((i) => i.assignedParticipantId !== null).length;
  return {
    total: items.length,
    taken,
    unassigned: items.length - taken,
    done: items.filter((i) => i.isDone).length,
  };
}

/** Texto corto para la tarjeta: "3 de 5 con dueño · faltan 2". */
export function summaryText(s: BringSummary): string {
  if (s.total === 0) return "Lista vacía";
  if (s.unassigned === 0) return `Todo tiene dueño (${s.total})`;
  return `${s.taken} de ${s.total} con dueño · falta${s.unassigned === 1 ? "" : "n"} ${s.unassigned}`;
}

export const bringItemSchema = z.object({
  name: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(1, "Escribe qué hay que llevar.").max(80, "Máximo 80 caracteres.")),
  quantity: z
    .string()
    .optional()
    .transform((v) => (v ?? "").trim())
    .pipe(z.string().max(40, "Cantidad demasiado larga."))
    .transform((v) => v || null),
  category: z.enum(BRING_CATEGORIES).optional(),
});

export type BringItemInput = z.output<typeof bringItemSchema>;
