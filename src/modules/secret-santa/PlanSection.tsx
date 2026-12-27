import { sayLine } from "@/server/voice";

import { getSecretSanta } from "./data";
import { SecretSantaCard, type SantaPersonView } from "./PlanCard";

export async function SecretSantaSection(props: {
  planId: string;
  title: string;
  people: SantaPersonView[];
  isOrganizer: boolean;
  canEdit: boolean;
  planLink: string;
}) {
  const [santa, revealLine] = await Promise.all([
    getSecretSanta(props.planId),
    sayLine("santaRevealed"),
  ]);
  return <SecretSantaCard {...props} santa={santa} revealLine={revealLine} />;
}
