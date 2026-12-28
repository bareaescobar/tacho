import type { ModulePerson } from "../shared/types";
import { getQuotes } from "./data";
import { QuotesCard } from "./PlanCard";

export async function QuotesSection(props: {
  planId: string;
  people: ModulePerson[];
  canEdit: boolean;
  isOrganizer: boolean;
}) {
  return <QuotesCard {...props} quotes={await getQuotes(props.planId)} />;
}
