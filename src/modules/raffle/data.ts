import "server-only";

import { createClient } from "@/lib/supabase/server";

export type RaffleView = {
  id: string;
  kind: "pick" | "teams";
  title: string;
  candidateIds: string[];
  winnerId: string | null;
  teamCount: number | null;
  teams: string[][] | null;
  seed: string;
  createdAt: string;
};

export async function getRaffles(planId: string): Promise<RaffleView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("raffles")
    .select(
      "id, kind, title, candidate_ids, winner_participant_id, team_count, teams, seed, created_at",
    )
    .eq("plan_id", planId)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    console.error("[raffle] Lista:", error);
    return [];
  }
  return data.map((r) => ({
    id: r.id,
    kind: r.kind as "pick" | "teams",
    title: r.title,
    candidateIds: r.candidate_ids,
    winnerId: r.winner_participant_id,
    teamCount: r.team_count,
    teams: (r.teams as string[][] | null) ?? null,
    seed: r.seed,
    createdAt: r.created_at,
  }));
}
