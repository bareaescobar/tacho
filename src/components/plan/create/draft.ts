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
  /** Cuadrilla elegida en "Quién" (se vincula al plan). */
  crewId: string | null;
  /** Deporte: plazas (null = sin límite). */
  capacity: number | null;
};

export function emptyDraft(templateKey: TemplateKey = "quick"): PlanDraft {
  return {
    templateKey,
    title: "",
    when: getTemplate(templateKey).defaultWhen ?? "undecided",
    date: "",
    time: "",
    members: [],
    crewId: null,
    capacity: null,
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

/** Borrador inicial; con `?cuadrilla=` ya trae a su gente y con `?fecha=`, el día. */
export function draftWithCrew(
  crews: readonly { id: string; memberIds: string[]; guests?: Guest[] }[],
  crewId?: string,
  memberId?: string,
  date?: string,
): PlanDraft {
  const base = emptyDraft();
  const draft: PlanDraft = date ? { ...base, when: "date", date } : base;
  const crew = crewId ? crews.find((c) => c.id === crewId) : undefined;
  const withCrew = crew
    ? { ...draft, crewId: crew.id, members: [...crew.memberIds], guests: [...(crew.guests ?? [])] }
    : draft;
  return memberId && !withCrew.members.includes(memberId)
    ? { ...withCrew, members: [...withCrew.members, memberId] }
    : withCrew;
}
