import { pendingSuggestions } from "@/lib/bring";
import { getTemplate } from "@/lib/plans/templates";

import { getBringItems } from "./data";
import { BringListCard } from "./PlanCard";

/** Carga los datos del módulo y pinta su tarjeta en la ficha. */
export async function BringListSection(props: {
  planId: string;
  templateKey: string | null;
  people: { id: string; name: string }[];
  myParticipantId: string | null;
  myUserId: string | null;
  isOrganizer: boolean;
  open: boolean;
  expensesEnabled?: boolean;
}) {
  const items = await getBringItems(props.planId);
  const suggestions = pendingSuggestions(
    getTemplate(props.templateKey).bringSuggestions ?? [],
    items.map((i) => i.name),
  );
  return <BringListCard {...props} items={items} suggestions={suggestions} />;
}
