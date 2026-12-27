import "server-only";

import { createClient } from "@/lib/supabase/server";

export type GiftPotView = {
  /** Soy la persona del cumple: no se enseña nada. */
  hidden: boolean;
  honoreeId: string | null;
  collectorId: string | null;
  gift: string | null;
  perPersonCents: number | null;
  paidIds: string[];
  /** Lista de deseos de la persona del cumple, si tiene cuenta y la ha escrito. */
  wishlist: string | null;
};

export async function getGiftPot(
  planId: string,
  honoreeUserId: (participantId: string) => string | null,
): Promise<GiftPotView> {
  const supabase = await createClient();
  const { data: hidden, error: hiddenError } = await supabase.rpc("gift_pot_hidden_for_me", {
    p_plan_id: planId,
  });
  if (hiddenError) console.error("[gift-pot] hidden:", hiddenError);
  if (hidden) {
    return {
      hidden: true,
      honoreeId: null,
      collectorId: null,
      gift: null,
      perPersonCents: null,
      paidIds: [],
      wishlist: null,
    };
  }
  const [pot, paid] = await Promise.all([
    supabase.from("gift_pots").select("*").eq("plan_id", planId).maybeSingle(),
    supabase.from("gift_pot_payments").select("participant_id").eq("plan_id", planId),
  ]);
  if (pot.error) console.error("[gift-pot] bote:", pot.error);
  if (paid.error) console.error("[gift-pot] pagos:", paid.error);
  const honoreeId = pot.data?.honoree_participant_id ?? null;
  const honoreeUser = honoreeId ? honoreeUserId(honoreeId) : null;
  let wishlist: string | null = null;
  if (honoreeUser) {
    const { data, error } = await supabase
      .from("wishlists")
      .select("body")
      .eq("user_id", honoreeUser)
      .maybeSingle();
    if (error) console.error("[gift-pot] lista de deseos:", error);
    wishlist = data?.body ?? null;
  }
  return {
    hidden: false,
    honoreeId,
    collectorId: pot.data?.collector_participant_id ?? null,
    gift: pot.data?.gift ?? null,
    perPersonCents: pot.data?.per_person_cents ?? null,
    paidIds: (paid.data ?? []).map((p) => p.participant_id),
    wishlist,
  };
}

/** ¿Soy la persona del cumple? Entonces ni se menciona el bote. */
export async function isGiftPotHidden(planId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("gift_pot_hidden_for_me", { p_plan_id: planId });
  if (error) console.error("[gift-pot] hidden:", error);
  return !!data;
}

/** Mi lista de deseos de cumpleaños (Perfil). */
export async function getMyWishlist(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "";
  const { data, error } = await supabase
    .from("wishlists")
    .select("body")
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) console.error("[gift-pot] mi lista:", error);
  return data?.body ?? "";
}
