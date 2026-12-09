import { nameKey } from "@/lib/plans/names";
import type { TemplateKey } from "@/lib/plans/templates";

/**
 * Deduce el tipo de plan (y con él el emoji) a partir del título, para no
 * tener que elegir plantilla: «Cena en casa de Ana» → 🔥, «Pádel» → ⚽. Pura.
 * Se compara sin tildes ni mayúsculas y por palabras enteras (o su comienzo).
 */
const RULES: readonly [TemplateKey, RegExp][] = [
  ["secret_santa", /\bamigo invisible\b/],
  ["birthday", /\bcumple(anos)?\b/],
  ["bbq", /\b(barbacoa|paella|perol|en casa|casa de)\b/],
  ["trip", /\b(viaje|escapada|casa rural|playa|camping)\b/],
  [
    "sport",
    /\b(padel|futbol|fut|baloncesto|basket|partido|tenis|bici|running|correr|gym|senderismo|ruta en)\b/,
  ],
  ["party", /\b(fiesta|feria|concierto|festival|lote|discoteca|boda|despedida)\b/],
  ["dinner", /\b(cena|comida|almuerzo|desayuno|brunch|restaurante|comer)\b/],
  ["quick", /\b(canas?|cervezas?|cafes?|tapas?|tapeo|copas?|vermu|vermut|paseo|birras?)\b/],
];

export function inferTemplate(title: string): TemplateKey | null {
  const text = nameKey(title);
  if (!text) return null;
  for (const [key, pattern] of RULES) {
    if (pattern.test(text)) return key;
  }
  return null;
}
