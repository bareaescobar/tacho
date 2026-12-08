import type { MessagePlan } from "@/lib/whatsapp/messages";

import { getRaffles } from "./data";
import { RaffleCard } from "./PlanCard";

export async function RaffleSection(props: {
  planId: string;
  people: { id: string; name: string; attending: boolean }[];
  canEdit: boolean;
  messagePlan: MessagePlan;
  planLink: string;
}) {
  const raffles = await getRaffles(props.planId);
  return <RaffleCard {...props} raffles={raffles} />;
}
