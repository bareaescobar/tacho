"use server";

import { revalidatePath } from "next/cache";

import { raffleSchema, type RaffleInput } from "@/lib/raffle";
import { createClient } from "@/lib/supabase/server";

export type RaffleResult = { ok: true; id: string } | { ok: false; message: string };

const ERRORS: Record<string, string> = {
  plan_closed: "Este plan está cancelado.",
  module_not_installed: "Este plan no tiene ruleta.",
  not_enough_candidates: "Hacen falta al menos 2 personas del plan.",
  invalid_team_count: "No hay gente para tantos equipos.",
  too_many_raffles: "Ya hay demasiados sorteos en este plan.",
};

/** El sorteo lo hace la base de datos (`draw_raffle`), nunca el navegador. */
export async function drawRaffle(planId: string, input: RaffleInput): Promise<RaffleResult> {
  const parsed = raffleSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const v = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("draw_raffle", {
    p_plan_id: planId,
    p_title: v.title,
    p_kind: v.kind,
    p_candidates: v.candidates,
    p_team_count: v.kind === "teams" ? v.teamCount : undefined,
  });
  if (error || !data) {
    console.error("[raffle] draw_raffle:", error);
    const key = Object.keys(ERRORS).find((k) => error?.message?.includes(k));
    return {
      ok: false,
      message: key ? ERRORS[key] : "La ruleta se ha atascado. ¿Probamos otra vez?",
    };
  }
  revalidatePath(`/plan/${planId}`);
  return { ok: true, id: data };
}
