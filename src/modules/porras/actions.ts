"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

import { moduleFail, type ModuleResult } from "../shared/result";

const ERR = {
  porra_closed: "Esta porra ya está cerrada.",
  too_many: "Ya hay muchas porras en este plan.",
  not_found: "Esa porra ya no existe.",
};
const clean = (s: string) => s.trim().replace(/\s+/g, " ");

export async function createPorra(planId: string, question: string): Promise<ModuleResult> {
  const q = clean(question);
  if (!q) return { ok: false, message: "Escribe la pregunta." };
  if (q.length > 140) return { ok: false, message: "La pregunta es muy larga." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("create_porra", { p_plan_id: planId, p_question: q });
  if (error) return moduleFail("porras", error, ERR);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

async function onPorra(
  planId: string,
  porraId: string,
  fn: (
    supabase: Awaited<ReturnType<typeof createClient>>,
  ) => PromiseLike<{ error: { message?: string } | null }>,
): Promise<ModuleResult> {
  if (!z.uuid().safeParse(porraId).success) return { ok: false, message: ERR.not_found };
  const supabase = await createClient();
  const { error } = await fn(supabase);
  if (error) return moduleFail("porras", error, ERR);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function saveGuess(planId: string, porraId: string, guess: string) {
  const g = clean(guess);
  if (!g) return { ok: false, message: "Escribe tu apuesta." } as ModuleResult;
  if (g.length > 80) return { ok: false, message: "Apuesta demasiado larga." } as ModuleResult;
  return onPorra(planId, porraId, (s) =>
    s.rpc("save_porra_guess", { p_porra_id: porraId, p_guess: g }),
  );
}

export async function closePorra(planId: string, porraId: string, result: string) {
  const r = clean(result);
  if (r.length > 80) return { ok: false, message: "Resultado demasiado largo." } as ModuleResult;
  return onPorra(planId, porraId, (s) =>
    s.rpc("close_porra", { p_porra_id: porraId, p_result: r }),
  );
}

export async function deletePorra(planId: string, porraId: string) {
  return onPorra(planId, porraId, (s) => s.rpc("delete_porra", { p_porra_id: porraId }));
}
