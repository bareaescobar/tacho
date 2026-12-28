"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { normalizeSongUrl } from "@/lib/playlist";
import { createClient } from "@/lib/supabase/server";

import { moduleFail, type ModuleResult } from "../shared/result";

export async function addSong(planId: string, title: string, url: string): Promise<ModuleResult> {
  const t = title.trim().replace(/\s+/g, " ");
  if (!t) return { ok: false, message: "Escribe la canción." };
  if (t.length > 120) return { ok: false, message: "Ese título es muy largo." };
  const link = url.trim() ? normalizeSongUrl(url) : null;
  if (url.trim() && !link) return { ok: false, message: "Ese enlace no parece válido." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_song", {
    p_plan_id: planId,
    p_title: t,
    p_url: link as string,
  });
  if (error) return moduleFail("playlist", error);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function removeSong(planId: string, songId: string): Promise<ModuleResult> {
  if (!z.uuid().safeParse(songId).success) return { ok: false, message: "Canción no válida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_song", { p_song_id: songId });
  if (error) return moduleFail("playlist", error);
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}
