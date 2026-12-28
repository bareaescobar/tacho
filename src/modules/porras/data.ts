import "server-only";

import { createClient } from "@/lib/supabase/server";

export type PorraView = {
  id: string;
  question: string;
  result: string | null;
  closedAt: string | null;
  createdBy: string | null;
  /** guess es null mientras está abierta (salvo la mía). */
  guesses: { participantId: string; guess: string | null }[];
};

type Raw = {
  id: string;
  question: string;
  result: string | null;
  closed_at: string | null;
  created_by: string | null;
  guesses: { participant_id: string; guess: string | null }[];
};

export async function getPorras(planId: string): Promise<PorraView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_porras", { p_plan_id: planId });
  if (error) console.error("[porras]", error);
  return ((data as Raw[] | null) ?? []).map((p) => ({
    id: p.id,
    question: p.question,
    result: p.result,
    closedAt: p.closed_at,
    createdBy: p.created_by,
    guesses: p.guesses.map((g) => ({ participantId: g.participant_id, guess: g.guess })),
  }));
}
