"use server";

import { revalidatePath } from "next/cache";

import { buildExpense, type ExpenseInput } from "@/lib/expenses";
import { createClient } from "@/lib/supabase/server";

export type ExpenseResult = { ok: true } | { ok: false; message: string };

const ERRORS: Record<string, string> = {
  plan_closed: "Este plan está cancelado.",
  module_not_installed: "Este plan no tiene gastos.",
  too_many_expenses: "Ya hay demasiados gastos en este plan.",
  invalid_splits: "El reparto no cuadra. Revisa los importes.",
  invalid_payer: "Quien pagó tiene que estar en el plan.",
  not_allowed: "Solo quien lo apuntó o quien organiza puede quitarlo.",
  invalid_settlement: "Ese pago no es válido.",
};

function fail(error: { message?: string }, fallback: string): ExpenseResult {
  console.error("[expenses]", error);
  const key = Object.keys(ERRORS).find((k) => error.message?.includes(k));
  return { ok: false, message: key ? ERRORS[key] : fallback };
}

export async function addExpense(planId: string, input: ExpenseInput): Promise<ExpenseResult> {
  const built = buildExpense(input);
  if (!built.ok) return built;
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_expense", {
    p_plan_id: planId,
    p_description: built.description,
    p_amount_cents: built.amountCents,
    p_paid_by: built.paidBy,
    p_split_mode: built.mode,
    p_splits: built.splits.map((s) => ({
      participant_id: s.participantId,
      amount_cents: s.amountCents,
    })),
  });
  if (error) return fail(error, "No hemos podido apuntar el gasto. Inténtalo otra vez.");
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function deleteExpense(planId: string, expenseId: string): Promise<ExpenseResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_expense", { p_expense_id: expenseId });
  if (error) return fail(error, "No hemos podido quitar el gasto.");
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function settleDebt(
  planId: string,
  from: string,
  to: string,
  amountCents: number,
): Promise<ExpenseResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_settlement", {
    p_plan_id: planId,
    p_from: from,
    p_to: to,
    p_amount_cents: amountCents,
  });
  if (error) return fail(error, "No hemos podido marcarlo como pagado.");
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function undoSettlement(planId: string, settlementId: string): Promise<ExpenseResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_settlement", { p_settlement_id: settlementId });
  if (error) return fail(error, "No hemos podido deshacerlo.");
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}
