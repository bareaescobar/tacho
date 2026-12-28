import "server-only";

import { createClient } from "@/lib/supabase/server";

export type RoundView = { id: string; paidBy: string; createdAt: string };

export async function getRounds(planId: string): Promise<RoundView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_rounds")
    .select("id, paid_by, created_at")
    .eq("plan_id", planId)
    .order("created_at");
  if (error) console.error("[rounds]", error);
  return (data ?? []).map((r) => ({ id: r.id, paidBy: r.paid_by, createdAt: r.created_at }));
}
