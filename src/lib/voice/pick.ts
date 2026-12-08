/**
 * Lógica pura de la voz de Tacho (PLAN.md §1b): elegir una variante de un
 * texto según el nivel de salero. Sin React ni Supabase.
 */

export const SALERO_LEVELS = ["arte", "normal"] as const;
export type SaleroLevel = (typeof SALERO_LEVELS)[number];
export const DEFAULT_SALERO: SaleroLevel = "arte";

/** Un momento de la app con sus variantes (3–5) en cada nivel de salero. */
export type VoiceLine = Readonly<Record<SaleroLevel, readonly string[]>>;

export function isSaleroLevel(value: unknown): value is SaleroLevel {
  return typeof value === "string" && (SALERO_LEVELS as readonly string[]).includes(value);
}

/** Normaliza un valor desconocido (cookie, perfil…) a un nivel válido. */
export function toSaleroLevel(value: unknown): SaleroLevel {
  return isSaleroLevel(value) ? value : DEFAULT_SALERO;
}

/**
 * Devuelve las variantes del nivel pedido. Si ese nivel no tiene ninguna,
 * cae al otro para no dejar nunca un hueco en la interfaz.
 */
export function variantsFor(line: VoiceLine, level: SaleroLevel): readonly string[] {
  if (line[level].length > 0) return line[level];
  const fallback: SaleroLevel = level === "arte" ? "normal" : "arte";
  return line[fallback];
}

/**
 * Elige una variante al azar. `random` se inyecta para poder testear
 * (debe devolver un número en [0, 1), como `Math.random`).
 */
export function pickLine(
  line: VoiceLine,
  level: SaleroLevel,
  random: () => number = Math.random,
): string {
  const variants = variantsFor(line, level);
  if (variants.length === 0) return "";
  const r = random();
  const safe = Number.isFinite(r) ? Math.min(Math.max(r, 0), 0.999999) : 0;
  return variants[Math.floor(safe * variants.length)];
}

/** Variante concreta por índice (con vuelta al principio). Útil para rotar textos. */
export function lineAt(line: VoiceLine, level: SaleroLevel, index: number): string {
  const variants = variantsFor(line, level);
  if (variants.length === 0) return "";
  const i = ((Math.trunc(index) % variants.length) + variants.length) % variants.length;
  return variants[i];
}

/** Rellena huecos como {name} o {ago} en un texto de Tacho. */
export function fillLine(text: string, vars: Readonly<Record<string, string>>): string {
  return text.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
}
