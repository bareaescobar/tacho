import { balances, formatEuros, minTransfers } from "@/lib/expenses";
import { buildWhatsAppMessage, whatsappLink, type MessagePlan } from "@/lib/whatsapp/messages";

import { getExpensesData } from "./data";
import { ExpensesCard } from "./PlanCard";

/** Carga los gastos, calcula el balance y pinta la tarjeta. */
export async function ExpensesSection(props: {
  planId: string;
  people: { id: string; name: string; attending: boolean }[];
  myParticipantId: string | null;
  myUserId: string | null;
  isOrganizer: boolean;
  canEdit: boolean;
  messagePlan: MessagePlan;
  planLink: string;
  initialDescription?: string;
}) {
  const { expenses, settlements } = await getExpensesData(props.planId);
  const net = balances(
    expenses.map((e) => ({ paidBy: e.paidBy, amountCents: e.amountCents, splits: e.splits })),
    settlements.map((s) => ({ from: s.from, to: s.to, amountCents: s.amountCents })),
  );
  const transfers = minTransfers(net);
  const totalCents = expenses.reduce((a, e) => a + e.amountCents, 0);
  const nameOf = new Map(props.people.map((p) => [p.id, p.name]));
  const summary = buildWhatsAppMessage("expenses", props.messagePlan, {
    link: props.planLink,
    expenses: {
      total: formatEuros(totalCents),
      transfers: transfers.map((t) => ({
        from: nameOf.get(t.from) ?? "Alguien",
        to: nameOf.get(t.to) ?? "Alguien",
        amount: formatEuros(t.amountCents),
      })),
    },
  });
  return (
    <ExpensesCard
      planId={props.planId}
      people={props.people}
      myParticipantId={props.myParticipantId}
      myUserId={props.myUserId}
      isOrganizer={props.isOrganizer}
      canEdit={props.canEdit}
      expenses={expenses}
      settlements={settlements}
      transfers={transfers}
      myBalance={props.myParticipantId ? (net.get(props.myParticipantId) ?? 0) : 0}
      totalCents={totalCents}
      summaryHref={whatsappLink(summary)}
      initialDescription={props.initialDescription}
    />
  );
}
