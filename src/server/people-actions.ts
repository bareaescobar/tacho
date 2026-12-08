"use server";

import { revalidatePath } from "next/cache";

import { isGoalDays } from "@/lib/people";
import { createClient } from "@/lib/supabase/server";

export type GoalResult = { ok: true } | { ok: false; message: string };

/** "Quiero ver a X cada…" (null = sin objetivo). Privado. */
export async function setPersonGoal(personId: string, days: number | null): Promise<GoalResult> {
  if (days !== null && !isGoalDays(days)) return { ok: false, message: "Elige una frecuencia." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_person_goal", {
    p_person_id: personId,
    // null = quitar (el tipo generado no lo refleja).
    p_every_days: days as number,
  });
  if (error) {
    console.error("[people] set_person_goal:", error);
    return { ok: false, message: "No hemos podido guardarlo. Inténtalo otra vez." };
  }
  revalidatePath(`/personas/${personId}`);
  revalidatePath("/");
  return { ok: true };
}
