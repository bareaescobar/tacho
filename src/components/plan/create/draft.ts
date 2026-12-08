import type { Guest } from "@/lib/plans/names";
import { getTemplate, type TemplateKey } from "@/lib/plans/templates";

export type WhenChoice = "today" | "tomorrow" | "weekend" | "date" | "undecided";

/** Borrador común a los dos modos de crear plan: generan exactamente lo mismo. */
export type PlanDraft = {
  templateKey: TemplateKey;
  title: string;
  when: WhenChoice;
  date: string;
  time: string;
  members: string[];
  guests: Guest[];
};

export function emptyDraft(templateKey: TemplateKey = "quick"): PlanDraft {
  return {
    templateKey,
    title: "",
    when: getTemplate(templateKey).defaultWhen ?? "undecided",
    date: "",
    time: "",
    members: [],
    guests: [],
  };
}

export const WHEN_OPTIONS: { value: WhenChoice; label: string }[] = [
  { value: "today", label: "Hoy" },
  { value: "tomorrow", label: "Mañana" },
  { value: "weekend", label: "Este finde" },
  { value: "date", label: "Elegir fecha" },
  { value: "undecided", label: "Aún no sé" },
];

export const TIME_SUGGESTIONS = ["10:00", "14:00", "18:00", "20:00", "21:30"] as const;
