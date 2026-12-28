import "server-only";

import { createClient } from "@/lib/supabase/server";

export type CapsuleView = {
  openAt: string | null;
  count: number;
  mine: string | null;
  /** Solo cuando ya se ha abierto. */
  messages: { participantId: string; body: string }[] | null;
};

type Raw = {
  open_at: string | null;
  count: number;
  mine: string | null;
  messages: { participant_id: string; body: string }[] | null;
} | null;

export async function getCapsule(planId: string): Promise<CapsuleView> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_capsule", { p_plan_id: planId });
  if (error) console.error("[capsule]", error);
  const r = data as Raw;
  return {
    openAt: r?.open_at ?? null,
    count: r?.count ?? 0,
    mine: r?.mine ?? null,
    messages: r?.messages?.map((m) => ({ participantId: m.participant_id, body: m.body })) ?? null,
  };
}
