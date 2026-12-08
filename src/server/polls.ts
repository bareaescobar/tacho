import "server-only";

import {
  bestOptionIds,
  isPollAnswer,
  optionLabel,
  tally,
  type PollAnswer,
  type PollKind,
  type Tally,
} from "@/lib/polls";
import { createClient } from "@/lib/supabase/server";

export type PollVoteView = { participantId: string; answer: PollAnswer };

export type PollOptionView = {
  id: string;
  text: string;
  startsAt: string | null;
  allDay: boolean;
  placeId: string | null;
  votes: PollVoteView[];
  tally: Tally;
};

export type PollView = {
  id: string;
  kind: PollKind;
  question: string;
  isClosed: boolean;
  winnerOptionId: string | null;
  createdAt: string;
  options: PollOptionView[];
  best: string[];
};

/** Votaciones del plan: abiertas primero, luego las cerradas más recientes. */
export async function getPlanPolls(planId: string): Promise<PollView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("polls")
    .select(
      "id, kind, question, is_closed, winner_option_id, created_at, options:poll_options!poll_options_poll_id_fkey(id, label, starts_at, all_day, place_id, sort_order, votes:poll_votes(participant_id, answer))",
    )
    .eq("plan_id", planId)
    .order("created_at", { ascending: false });
  if (error) {
    console.error("[polls] Votaciones:", error);
    return [];
  }

  const polls = (data ?? []).map((p) => {
    const options: PollOptionView[] = [...p.options]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((o) => {
        const votes = o.votes
          .filter((v) => isPollAnswer(v.answer))
          .map((v) => ({ participantId: v.participant_id, answer: v.answer as PollAnswer }));
        return {
          id: o.id,
          text: optionLabel(o),
          startsAt: o.starts_at,
          allDay: o.all_day,
          placeId: o.place_id,
          votes,
          tally: tally(votes.map((v) => v.answer)),
        };
      });
    return {
      id: p.id,
      kind: p.kind as PollKind,
      question: p.question,
      isClosed: p.is_closed,
      winnerOptionId: p.winner_option_id,
      createdAt: p.created_at,
      options,
      best: bestOptionIds(
        options.map((o) => ({ id: o.id, answers: o.votes.map((v) => v.answer) })),
      ),
    };
  });
  return [...polls.filter((p) => !p.isClosed), ...polls.filter((p) => p.isClosed)];
}
