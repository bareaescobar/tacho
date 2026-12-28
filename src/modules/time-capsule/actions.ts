"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import { moduleFail, type ModuleResult } from "../shared/result";

const ERR = {
  invalid_date: "Elige un día a partir de mañana (y como mucho dentro de 20 años).",
  capsule_open: "La cápsula ya se ha abierto: no se puede escribir más.",
};

export async function setCapsuleDate(planId: string, date: string): Promise<ModuleResult> {
  if (!z.iso.date().safeParse(date).success) return { ok: false, message: ERR.invalid_date };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_capsule_open_at", {
    p_plan_id: planId,
    // Por la mañana en Madrid.
    p_open_at: `${date}T09:00:00+01:00`,
  });
  if (error) return moduleFail("capsule", error, ERR);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function saveCapsuleMessage(planId: string, body: string): Promise<ModuleResult> {
  const text = body.trim();
  if (text.length > 1000) return { ok: false, message: "El mensaje es muy largo (máximo 1000)." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_capsule_message", { p_plan_id: planId, p_body: text });
  if (error) return moduleFail("capsule", error, ERR);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}
