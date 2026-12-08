import "server-only";

import type { SplitMode } from "@/lib/expenses";
import { createClient } from "@/lib/supabase/server";

export type ExpenseView = {
  id: string;
  description: string;
  amountCents: number;
  paidBy: string;
  mode: SplitMode;
  splits: { participantId: string; amountCents: number }[];
  createdBy: string | null;
  createdAt: string;
};

export type SettlementView = {
  id: string;
  from: string;
  to: string;
  amountCents: number;
  createdBy: string | null;
  createdAt: string;
};

export async function getExpensesData(
  planId: string,
): Promise<{ expenses: ExpenseView[]; settlements: SettlementView[] }> {
  const supabase = await createClient();
  const [exp, set] = await Promise.all([
    supabase
      .from("expenses")
      .select(
        "id, description, amount_cents, paid_by_participant_id, split_mode, created_by, created_at, expense_splits(participant_id, amount_cents)",
      )
      .eq("plan_id", planId)
      .order("created_at", { ascending: false }),
    supabase
      .from("settlements")
      .select("id, from_participant_id, to_participant_id, amount_cents, created_by, created_at")
      .eq("plan_id", planId)
      .order("created_at", { ascending: false }),
  ]);
  if (exp.error) console.error("[expenses] Gastos:", exp.error);
  if (set.error) console.error("[expenses] Pagos:", set.error);
  return {
    expenses: (exp.data ?? []).map((e) => ({
      id: e.id,
      description: e.description,
      amountCents: e.amount_cents,
      paidBy: e.paid_by_participant_id,
      mode: e.split_mode as SplitMode,
      splits: e.expense_splits.map((s) => ({
        participantId: s.participant_id,
        amountCents: s.amount_cents,
      })),
      createdBy: e.created_by,
      createdAt: e.created_at,
    })),
    settlements: (set.data ?? []).map((s) => ({
      id: s.id,
      from: s.from_participant_id,
      to: s.to_participant_id,
      amountCents: s.amount_cents,
      createdBy: s.created_by,
      createdAt: s.created_at,
    })),
  };
}
