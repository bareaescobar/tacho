import { encodeGuest } from "@/lib/plans/names";
import { getTemplate } from "@/lib/plans/templates";

import type { PlanDraft } from "./draft";

/** Serializa el borrador al FormData que espera la acción createPlan. */
export function HiddenFields({ draft, mode }: { draft: PlanDraft; mode: "wizard" | "quick" }) {
  return (
    <>
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="templateKey" value={draft.templateKey} />
      <input type="hidden" name="emoji" value={getTemplate(draft.templateKey).emoji} />
      <input type="hidden" name="title" value={draft.title} />
      <input type="hidden" name="when" value={draft.when} />
      {draft.when === "date" ? <input type="hidden" name="date" value={draft.date} /> : null}
      {draft.when !== "undecided" && draft.time ? (
        <input type="hidden" name="time" value={draft.time} />
      ) : null}
      {draft.templateKey === "sport" && draft.capacity ? (
        <input type="hidden" name="capacity" value={draft.capacity} />
      ) : null}
      {draft.crewId ? <input type="hidden" name="crew" value={draft.crewId} /> : null}
      {draft.members.map((id) => (
        <input key={id} type="hidden" name="member" value={id} />
      ))}
      {draft.guests.map((g) => (
        <input key={g.name} type="hidden" name="guest" value={encodeGuest(g)} />
      ))}
    </>
  );
}
