"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { parseFp } from "@/lib/family-points";
import { createClient } from "@/lib/supabase/server";

export type FpResult = { ok: true } | { ok: false; message: string };

const OOPS = "Ojú, algo ha fallado. ¿Lo intentamos otra vez?";

export async function addFamilyPoints(input: {
  amount: string;
  reason: string;
  kind: "earn" | "spend";
  planId?: string | null;
}): Promise<FpResult> {
  const v = parseFp(input);
  if (!v.ok) return v;
  const planId = input.planId && z.uuid().safeParse(input.planId).success ? input.planId : null;
  const supabase = await createClient();
  const { error } = await supabase
    .from("family_points_ledger")
    .insert({ delta: v.delta, reason: v.reason, plan_id: planId });
  if (error) {
    console.error("[fp] apuntar:", error);
    return { ok: false, message: OOPS };
  }
  revalidatePath("/puntos");
  if (planId) revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function deleteFamilyPoints(id: string): Promise<FpResult> {
  if (!z.uuid().safeParse(id).success) return { ok: false, message: OOPS };
  const supabase = await createClient();
  const { error } = await supabase.from("family_points_ledger").delete().eq("id", id);
  if (error) {
    console.error("[fp] borrar:", error);
    return { ok: false, message: OOPS };
  }
  revalidatePath("/puntos");
  return { ok: true };
}
