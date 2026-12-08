import "server-only";

import type { ReviewTag } from "@/lib/diary";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";
import { getCoverPhotos } from "@/server/photos";

export type MyReview = { rating: number; tags: ReviewTag[]; note: string | null };

export type DiaryEntry = {
  planId: string;
  title: string;
  emoji: string | null;
  startsAt: string | null;
  allDay: boolean;
  coverUrl: string | null;
  review: MyReview | null;
};

/** Mi valoración privada de un plan (RLS: solo la mía). */
export async function getMyReview(planId: string): Promise<MyReview | null> {
  const { user } = await getSession();
  if (!user) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_reviews")
    .select("rating, tags, note")
    .eq("plan_id", planId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error) console.error("[diary] Valoración:", error);
  return data ? { rating: data.rating, tags: data.tags as ReviewTag[], note: data.note } : null;
}

/** Diario: planes terminados en los que estaba (menos los que dije que no). */
export async function getDiary(): Promise<DiaryEntry[]> {
  const { user } = await getSession();
  if (!user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_participants")
    .select("rsvp, plan:plans!inner(id, title, emoji, starts_at, all_day, status)")
    .eq("user_id", user.id)
    .eq("plan.status", "done")
    .neq("rsvp", "not_going");
  if (error) {
    console.error("[diary] Lista:", error);
    throw new Error("No se pudo cargar el diario");
  }
  const plans = (data ?? []).map((r) => r.plan).filter(Boolean);
  const ids = plans.map((p) => p.id);
  const [covers, reviews] = await Promise.all([
    getCoverPhotos(ids),
    ids.length
      ? supabase
          .from("plan_reviews")
          .select("plan_id, rating, tags, note")
          .eq("user_id", user.id)
          .in("plan_id", ids)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (reviews.error) console.error("[diary] Valoraciones:", reviews.error);
  const reviewOf = new Map((reviews.data ?? []).map((r) => [r.plan_id, r]));
  return plans.map((p) => {
    const r = reviewOf.get(p.id);
    return {
      planId: p.id,
      title: p.title,
      emoji: p.emoji,
      startsAt: p.starts_at,
      allDay: p.all_day,
      coverUrl: covers.get(p.id) ?? null,
      review: r ? { rating: r.rating, tags: r.tags as ReviewTag[], note: r.note } : null,
    };
  });
}
