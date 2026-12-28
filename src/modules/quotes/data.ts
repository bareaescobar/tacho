import "server-only";

import { createClient } from "@/lib/supabase/server";

export type QuoteView = {
  id: string;
  quote: string;
  saidBy: string | null;
  addedBy: string | null;
};

export async function getQuotes(planId: string): Promise<QuoteView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_quotes")
    .select("id, quote, said_by, added_by")
    .eq("plan_id", planId)
    .order("created_at");
  if (error) console.error("[quotes]", error);
  return (data ?? []).map((q) => ({
    id: q.id,
    quote: q.quote,
    saidBy: q.said_by,
    addedBy: q.added_by,
  }));
}
