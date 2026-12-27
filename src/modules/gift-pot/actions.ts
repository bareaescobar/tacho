"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { parseEuros } from "@/lib/expenses";
import { createClient } from "@/lib/supabase/server";

export type GiftPotResult = { ok: true } | { ok: false; message: string };

const ERRORS: Record<string, string> = {
  not_allowed: "Esto no lo puedes tocar tú. 🤫",
  plan_closed: "Este plan está cancelado.",
  unknown_participant: "Esa persona no está en el plan.",
  honoree_is_me: "No puedes ser tú quien cumple: ¡entonces verías el bote!",
  honoree_pays: "La persona del cumple no pone para su regalo.",
  too_long: "La lista es demasiado larga (máximo 1000 caracteres).",
};

function fail(where: string, error: { message?: string } | null): GiftPotResult {
  console.error(`[gift-pot] ${where}:`, error);
  const key = Object.keys(ERRORS).find((k) => error?.message?.includes(k));
  return {
    ok: false,
    message: key ? ERRORS[key] : "Ojú, algo ha fallado. ¿Lo intentamos otra vez?",
  };
}

const settingsSchema = z.object({
  honoreeId: z.union([z.literal(""), z.uuid()]),
  collectorId: z.union([z.literal(""), z.uuid()]),
  gift: z.string().trim().max(200),
  perPerson: z.string().trim().max(12),
});

export async function saveGiftPot(
  planId: string,
  input: z.input<typeof settingsSchema>,
): Promise<GiftPotResult> {
  const v = settingsSchema.safeParse(input);
  if (!v.success) return { ok: false, message: "Revisa los datos del bote." };
  const cents = v.data.perPerson ? parseEuros(v.data.perPerson) : null;
  if (v.data.perPerson && cents === null) {
    return { ok: false, message: "Escribe un importe válido (por ejemplo, 15)." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_gift_pot", {
    p_plan_id: planId,
    p_honoree_participant_id: (v.data.honoreeId || null) as string,
    p_collector_participant_id: (v.data.collectorId || null) as string,
    p_gift: v.data.gift,
    p_per_person_cents: cents as number,
  });
  if (error) return fail("ajustes", error);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function setGiftPotPaid(
  planId: string,
  participantId: string,
  paid: boolean,
): Promise<GiftPotResult> {
  if (!z.uuid().safeParse(participantId).success)
    return { ok: false, message: ERRORS.unknown_participant };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_gift_pot_paid", {
    p_plan_id: planId,
    p_participant_id: participantId,
    p_paid: paid,
  });
  if (error) return fail("pago", error);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

/** Mi lista de deseos de cumpleaños (Perfil). */
export async function saveWishlist(body: string): Promise<GiftPotResult> {
  const text = String(body ?? "").slice(0, 2000);
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_wishlist", { p_body: text });
  if (error) return fail("lista de deseos", error);
  revalidatePath("/perfil");
  return { ok: true };
}
