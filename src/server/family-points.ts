import "server-only";

import { fpBalance, type FpEntry } from "@/lib/family-points";
import { createClient } from "@/lib/supabase/server";

/** Mis family points: apuntes (los más nuevos primero) y saldo. Solo los míos. */
export async function getFamilyPoints(): Promise<{ entries: FpEntry[]; balance: number }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("family_points_ledger")
    .select("id, delta, reason, plan_id, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) console.error("[fp] apuntes:", error);
  const entries = (data ?? []).map((e) => ({
    id: e.id,
    delta: e.delta,
    reason: e.reason,
    planId: e.plan_id,
    createdAt: e.created_at,
  }));
  return { entries, balance: fpBalance(entries) };
}
