import "server-only";

import { createClient } from "@/lib/supabase/server";

export type SecretSantaView = {
  budgetCents: number | null;
  revealAt: string | null;
  drawnAt: string | null;
  exclusions: [string, string][];
  /** Mi lista de deseos. */
  myWishlist: string;
  /** A quién le regalo (solo yo lo veo). */
  mine: { receiverId: string; name: string; wishlist: string | null } | null;
};

export async function getSecretSanta(planId: string): Promise<SecretSantaView> {
  const supabase = await createClient();
  const [settings, exclusions, wish, mine] = await Promise.all([
    supabase.from("secret_santa").select("*").eq("plan_id", planId).maybeSingle(),
    supabase
      .from("secret_santa_exclusions")
      .select("a_participant_id, b_participant_id")
      .eq("plan_id", planId),
    supabase.from("secret_santa_wishes").select("wishlist").eq("plan_id", planId).maybeSingle(),
    supabase.rpc("get_my_secret_santa", { p_plan_id: planId }),
  ]);
  for (const [what, r] of Object.entries({ settings, exclusions, wish, mine })) {
    if (r.error) console.error(`[secret-santa] ${what}:`, r.error);
  }
  const m = mine.data?.[0];
  return {
    budgetCents: settings.data?.budget_cents ?? null,
    revealAt: settings.data?.reveal_at ?? null,
    drawnAt: settings.data?.drawn_at ?? null,
    exclusions: (exclusions.data ?? []).map((e) => [e.a_participant_id, e.b_participant_id]),
    myWishlist: wish.data?.wishlist ?? "",
    mine: m
      ? { receiverId: m.receiver_participant_id, name: m.receiver_name, wishlist: m.wishlist }
      : null,
  };
}
