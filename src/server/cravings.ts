import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";

export type CravingView = {
  id: string;
  crewId: string | null;
  /** null si se lanzó a gente suelta. */
  crewName: string | null;
  crewEmoji: string | null;
  emoji: string | null;
  what: string;
  where: string | null;
  startsAt: string;
  expiresAt: string;
  planId: string | null;
  createdBy: string;
  creatorName: string;
  people: { userId: string; name: string }[];
  amIn: boolean;
  mine: boolean;
};

/** "Me apetece…" vivos de mis cuadrillas (o uno concreto). */
export async function getCravings(opts: { id?: string } = {}): Promise<CravingView[]> {
  const { user } = await getSession();
  if (!user) return [];
  const supabase = await createClient();
  let query = supabase
    .from("cravings")
    .select(
      "id, crew_id, emoji, what, place_hint, starts_at, expires_at, plan_id, created_by, crew:crews(name, emoji), joins:craving_joins(user_id, created_at, profile:profiles(display_name))",
    )
    .is("cancelled_at", null)
    .order("starts_at");
  query = opts.id ? query.eq("id", opts.id) : query.gt("expires_at", new Date().toISOString());
  const { data, error } = await query.limit(20);
  if (error) {
    console.error("[cravings] Lista:", error);
    return [];
  }
  return (data ?? []).map((c) => {
    const people = [...(c.joins ?? [])]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((j) => ({ userId: j.user_id, name: j.profile?.display_name || "Alguien" }));
    return {
      id: c.id,
      crewId: c.crew_id,
      crewName: c.crew_id ? (c.crew?.name ?? "Cuadrilla") : null,
      crewEmoji: c.crew?.emoji ?? null,
      emoji: c.emoji,
      what: c.what,
      where: c.place_hint,
      startsAt: c.starts_at,
      expiresAt: c.expires_at,
      planId: c.plan_id,
      createdBy: c.created_by,
      creatorName: people.find((p) => p.userId === c.created_by)?.name ?? "Alguien",
      people,
      amIn: people.some((p) => p.userId === user.id),
      mine: c.created_by === user.id,
    };
  });
}

/** Quien abre el enlace de un «Me apetece…» vivo pasa a verlo (y puede apuntarse). */
export async function openCraving(id: string): Promise<void> {
  const { user } = await getSession();
  if (!user) return;
  const supabase = await createClient();
  const { error } = await supabase.rpc("open_craving", { p_craving_id: id });
  if (error) console.error("[cravings] open_craving:", error);
}
