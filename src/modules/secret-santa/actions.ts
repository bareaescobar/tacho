"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { parseEuros } from "@/lib/expenses";
import { createClient } from "@/lib/supabase/server";

export type SantaResult = { ok: true } | { ok: false; message: string };

const ERRORS: Record<string, string> = {
  not_organizer: "Esto solo lo puede hacer quien organiza.",
  plan_closed: "Este plan está cancelado.",
  module_not_installed: "Este plan no tiene amigo invisible.",
  already_drawn: "El sorteo ya está hecho.",
  not_enough_people: "Hacen falta al menos 3 personas con cuenta en el plan.",
  impossible_draw: "Con esas parejas prohibidas no sale ningún reparto. Quita alguna.",
  invalid_pairs: "Alguna pareja no es válida.",
  invalid_budget: "Ese presupuesto no parece válido.",
  too_long: "La lista es demasiado larga (máximo 500 caracteres).",
};

function fail(where: string, error: { message?: string } | null): SantaResult {
  console.error(`[secret-santa] ${where}:`, error);
  const key = Object.keys(ERRORS).find((k) => error?.message?.includes(k));
  return {
    ok: false,
    message: key ? ERRORS[key] : "Ojú, algo ha fallado. ¿Lo intentamos otra vez?",
  };
}

const done = (planId: string): SantaResult => {
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
};

const settingsSchema = z.object({
  budget: z.string().trim().max(12),
  revealDate: z.union([z.literal(""), z.iso.date()]),
});

/** Presupuesto (en euros, opcional) y día de la entrega (opcional). */
export async function saveSantaSettings(
  planId: string,
  input: { budget: string; revealDate: string },
): Promise<SantaResult> {
  const v = settingsSchema.safeParse(input);
  if (!v.success) return { ok: false, message: "Revisa el presupuesto y la fecha." };
  const cents = v.data.budget ? parseEuros(v.data.budget) : null;
  if (v.data.budget && cents === null) return { ok: false, message: ERRORS.invalid_budget };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_secret_santa", {
    p_plan_id: planId,
    p_budget_cents: cents as number,
    // Mediodía en Madrid: el día no cambia con la zona horaria.
    p_reveal_at: (v.data.revealDate ? `${v.data.revealDate}T12:00:00+01:00` : null) as string,
  });
  return error ? fail("ajustes", error) : done(planId);
}

export async function saveSantaExclusions(
  planId: string,
  pairs: [string, string][],
): Promise<SantaResult> {
  const ok = z
    .array(z.tuple([z.uuid(), z.uuid()]))
    .max(50)
    .safeParse(pairs);
  if (!ok.success) return { ok: false, message: ERRORS.invalid_pairs };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_secret_santa_exclusions", {
    p_plan_id: planId,
    p_pairs: ok.data,
  });
  return error ? fail("exclusiones", error) : done(planId);
}

export async function saveMyWishlist(planId: string, text: string): Promise<SantaResult> {
  if (text.length > 500) return { ok: false, message: ERRORS.too_long };
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_my_wishlist", { p_plan_id: planId, p_wishlist: text });
  return error ? fail("deseos", error) : done(planId);
}

/** El sorteo lo hace la base de datos (`draw_secret_santa`), nunca el navegador. */
export async function drawSecretSantaAction(planId: string): Promise<SantaResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("draw_secret_santa", { p_plan_id: planId });
  return error ? fail("sorteo", error) : done(planId);
}

export async function undoSecretSanta(planId: string): Promise<SantaResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("undo_secret_santa", { p_plan_id: planId });
  return error ? fail("deshacer", error) : done(planId);
}
