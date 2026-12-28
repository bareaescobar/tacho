"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import { moduleFail, type ModuleResult } from "../shared/result";

export async function logRound(planId: string, participantId: string): Promise<ModuleResult> {
  if (!z.uuid().safeParse(participantId).success)
    return { ok: false, message: "Elige quién paga." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("log_round", {
    p_plan_id: planId,
    p_participant_id: participantId,
  });
  if (error)
    return moduleFail("rounds", error, { unknown_participant: "Esa persona no está en el plan." });
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function undoRound(planId: string): Promise<ModuleResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("undo_round", { p_plan_id: planId });
  if (error) return moduleFail("rounds", error);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}
