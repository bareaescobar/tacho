"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import { moduleFail, type ModuleResult } from "../shared/result";

export async function addQuote(
  planId: string,
  quote: string,
  saidBy: string,
): Promise<ModuleResult> {
  const q = quote
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^["«“]|["»”]$/g, "");
  if (!q) return { ok: false, message: "Escribe la frase." };
  if (q.length > 200) return { ok: false, message: "La frase es muy larga." };
  if (saidBy.trim().length > 60) return { ok: false, message: "El nombre es muy largo." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_quote", {
    p_plan_id: planId,
    p_quote: q,
    p_said_by: saidBy.trim(),
  });
  if (error) return moduleFail("quotes", error);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function deleteQuote(planId: string, quoteId: string): Promise<ModuleResult> {
  if (!z.uuid().safeParse(quoteId).success) return { ok: false, message: "Frase no válida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_quote", { p_quote_id: quoteId });
  if (error) return moduleFail("quotes", error);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}
