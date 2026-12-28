import "server-only";

import { createClient } from "@/lib/supabase/server";

export type SongView = { id: string; title: string; url: string | null; addedBy: string | null };

export async function getPlaylist(planId: string): Promise<SongView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("playlist_songs")
    .select("id, title, url, added_by")
    .eq("plan_id", planId)
    .order("created_at");
  if (error) console.error("[playlist]", error);
  return (data ?? []).map((s) => ({ id: s.id, title: s.title, url: s.url, addedBy: s.added_by }));
}
