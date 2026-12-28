import type { ModulePerson } from "../shared/types";
import { getPorras } from "./data";
import { PorrasCard } from "./PlanCard";

export async function PorrasSection(props: {
  planId: string;
  people: ModulePerson[];
  canEdit: boolean;
  isOrganizer: boolean;
}) {
  return <PorrasCard {...props} porras={await getPorras(props.planId)} />;
}
