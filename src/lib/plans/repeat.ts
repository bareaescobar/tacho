import { format } from "date-fns";

import { inMadrid } from "@/lib/dates";
import { isTemplateKey, type TemplateKey } from "@/lib/plans/templates";

/** «Repetir plan»: qué se copia de un plan anterior (todo menos la fecha). */
export type RepeatSource = {
  plan: {
    title: string;
    template_key: string;
    starts_at: string | null;
    all_day: boolean;
    crew_id: string | null;
    max_participants: number | null;
  };
  participants: { userId: string | null; name: string; isMe: boolean; role: string }[];
  officialPlace: { name: string; address: string | null } | null;
};

export type RepeatDraft = {
  templateKey: TemplateKey;
  title: string;
  time: string;
  members: string[];
  guestNames: string[];
  crewId: string | null;
  capacity: number | null;
  place: { name: string; address: string };
};

export function repeatDraft({ plan, participants, officialPlace }: RepeatSource): RepeatDraft {
  const others = participants.filter((p) => !p.isMe);
  return {
    templateKey: isTemplateKey(plan.template_key) ? plan.template_key : "quick",
    title: plan.title,
    // Misma hora (en Madrid) si la tenía; la fecha se elige de nuevo.
    time: plan.starts_at && !plan.all_day ? format(inMadrid(plan.starts_at), "HH:mm") : "",
    members: [...new Set(others.flatMap((p) => (p.userId ? [p.userId] : [])))],
    guestNames: [...new Set(others.filter((p) => !p.userId).map((p) => p.name))],
    crewId: plan.crew_id,
    capacity: plan.max_participants,
    place: { name: officialPlace?.name ?? "", address: officialPlace?.address ?? "" },
  };
}
