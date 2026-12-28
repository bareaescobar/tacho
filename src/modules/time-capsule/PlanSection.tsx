import type { ModulePerson } from "../shared/types";
import { getCapsule } from "./data";
import { TimeCapsuleCard } from "./PlanCard";

export async function TimeCapsuleSection(props: {
  planId: string;
  people: ModulePerson[];
  canEdit: boolean;
  isOrganizer: boolean;
}) {
  return <TimeCapsuleCard {...props} capsule={await getCapsule(props.planId)} />;
}
