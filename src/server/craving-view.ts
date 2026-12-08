import "server-only";

import type { CravingCardData } from "@/components/cravings/CravingCard";
import { cravingText } from "@/lib/cravings";
import { cravingMessage, whatsappLink } from "@/lib/whatsapp/messages";

import type { CravingView } from "./cravings";

export function toCravingCard(c: CravingView, siteUrl: string, now = new Date()): CravingCardData {
  const text = cravingText(
    { emoji: c.emoji, what: c.what, where: c.where, startsAt: c.startsAt },
    now,
  );
  return {
    id: c.id,
    text,
    crewName: c.crewName,
    crewEmoji: c.crewEmoji,
    people: c.people.map((p) => p.name),
    planId: c.planId,
    amIn: c.amIn,
    mine: c.mine,
    shareUrl: whatsappLink(cravingMessage(text, `${siteUrl}/me-apetece/${c.id}`)),
  };
}
