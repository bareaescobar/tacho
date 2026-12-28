import type { ModulePerson } from "../shared/types";
import { getRounds } from "./data";
import { RoundsCard } from "./PlanCard";

export async function RoundsSection(props: {
  planId: string;
  people: ModulePerson[];
  canEdit: boolean;
}) {
  return <RoundsCard {...props} rounds={await getRounds(props.planId)} />;
}
