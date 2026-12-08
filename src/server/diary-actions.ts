"use server";

import { revalidatePath } from "next/cache";

import { reviewSchema, type ReviewInput } from "@/lib/diary";
import { createClient } from "@/lib/supabase/server";

export type DiaryResult = { ok: true } | { ok: false; message: string };

/** Guarda mi valoración privada (solo la veo yo). */
export async function saveReview(planId: string, input: ReviewInput): Promise<DiaryResult> {
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_plan_review", {
    p_plan_id: planId,
    p_rating: parsed.data.rating,
    p_tags: parsed.data.tags,
    p_note: parsed.data.note,
  });
  if (error) {
    console.error("[diary] save_plan_review:", error);
    return {
      ok: false,
      message: error.message.includes("not_finished")
        ? "Podrás valorarlo cuando haya empezado el plan."
        : "No hemos podido guardar tu valoración. Inténtalo otra vez.",
    };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/diario");
  return { ok: true };
}

/** Quien organiza da el plan por terminado (si ya ha empezado). */
export async function finishPlan(planId: string): Promise<DiaryResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("finish_plan", { p_plan_id: planId });
  if (error) {
    console.error("[diary] finish_plan:", error);
    return {
      ok: false,
      message: error.message.includes("not_started")
        ? "El plan todavía no ha empezado."
        : "No hemos podido cerrarlo. Inténtalo otra vez.",
    };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/diario");
  revalidatePath("/");
  return { ok: true };
}
