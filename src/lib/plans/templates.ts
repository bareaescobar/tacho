import type { KeyInfoSuggestion } from "./key-info";

/**
 * Plantillas de plan (PLAN.md §5). En H2 solo es metadata: los módulos
 * se instalarán de verdad en H7.
 */
export const TEMPLATE_KEYS = [
  "quick",
  "dinner",
  "bbq",
  "birthday",
  "trip",
  "sport",
  "party",
  "secret_santa",
  "custom",
] as const;

export type TemplateKey = (typeof TEMPLATE_KEYS)[number];

export type ModuleKey =
  "bring_list" | "expenses" | "raffle" | "secret_santa" | "poll" | "car_rides" | "gift_pot";

export type PlanTemplate = {
  key: TemplateKey;
  name: string;
  emoji: string;
  titleSuggestions: readonly string[];
  modules: readonly ModuleKey[];
  /** Atajo de "cuándo" propuesto por defecto. */
  defaultWhen?: "today" | "weekend";
  /** Sugerencias de info clave (PLAN.md §6.3). */
  keyInfo?: readonly KeyInfoSuggestion[];
};

const COMMON_KEY_INFO: readonly KeyInfoSuggestion[] = [
  { label: "Teléfono reserva", icon: "phone" },
  { label: "Reservado a nombre de", icon: "user" },
];

export const PLAN_TEMPLATES: readonly PlanTemplate[] = [
  {
    key: "quick",
    name: "Rápido",
    emoji: "🍺",
    titleSuggestions: ["Cañas", "Café", "Unas tapas", "Paseo"],
    modules: [],
    defaultWhen: "today",
  },
  {
    key: "dinner",
    name: "Comida o cena",
    emoji: "🍽️",
    titleSuggestions: ["Cena", "Comida", "Desayuno", "Brunch"],
    modules: ["expenses"],
    keyInfo: [{ label: "Mesa", icon: "hash" }, ...COMMON_KEY_INFO],
  },
  {
    key: "bbq",
    name: "Barbacoa o en casa",
    emoji: "🔥",
    titleSuggestions: ["Barbacoa", "Cena en casa", "Paella"],
    modules: ["bring_list", "expenses"],
    keyInfo: [
      { label: "Timbre", icon: "bell" },
      { label: "Aparcamiento", icon: "car" },
      { label: "Wifi", icon: "wifi" },
    ],
    defaultWhen: "weekend",
  },
  {
    key: "birthday",
    name: "Cumpleaños",
    emoji: "🎂",
    titleSuggestions: ["Cumple de…", "Fiesta sorpresa"],
    modules: ["bring_list", "gift_pot"],
  },
  {
    key: "trip",
    name: "Viaje o escapada",
    emoji: "🧳",
    titleSuggestions: ["Escapada", "Viaje", "Casa rural", "Playa"],
    modules: ["expenses", "car_rides"],
    keyInfo: [
      { label: "Alojamiento", icon: "home" },
      { label: "Check-in", icon: "clock" },
      { label: "Código", icon: "key" },
      { label: "Wifi", icon: "wifi" },
    ],
    defaultWhen: "weekend",
  },
  {
    key: "sport",
    name: "Partido",
    emoji: "⚽",
    titleSuggestions: ["Pádel", "Fútbol", "Baloncesto", "Ruta en bici"],
    modules: ["expenses", "raffle"],
    keyInfo: [
      { label: "Pista", icon: "hash" },
      { label: "Club", icon: "pin" },
      { label: "Reservado por", icon: "user" },
    ],
  },
  {
    key: "party",
    name: "Fiesta",
    emoji: "🎉",
    titleSuggestions: ["Fiesta", "Lote", "Feria", "Concierto"],
    modules: ["bring_list", "raffle", "expenses"],
    keyInfo: [
      { label: "Timbre", icon: "bell" },
      { label: "Entradas", icon: "ticket" },
    ],
    defaultWhen: "weekend",
  },
  {
    key: "secret_santa",
    name: "Amigo invisible",
    emoji: "🎁",
    titleSuggestions: ["Amigo invisible", "Cena de Navidad"],
    modules: ["secret_santa"],
  },
  { key: "custom", name: "Personalizado", emoji: "✨", titleSuggestions: [], modules: [] },
];

export function getTemplate(key: string | null | undefined): PlanTemplate {
  return PLAN_TEMPLATES.find((t) => t.key === key) ?? PLAN_TEMPLATES[0];
}

export function isTemplateKey(key: unknown): key is TemplateKey {
  return typeof key === "string" && (TEMPLATE_KEYS as readonly string[]).includes(key);
}
