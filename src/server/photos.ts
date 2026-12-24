import "server-only";

import { cache } from "react";

import { PHOTO_BUCKET } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";

export type PhotoView = {
  id: string;
  url: string;
  userId: string;
  createdAt: string;
};

const SIGNED_TTL = 60 * 60; // 1 h

/** Fotos del plan con URL firmada (bucket privado). */
export const getPlanPhotos = cache(async (planId: string): Promise<PhotoView[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_photos")
    .select("id, user_id, storage_path, created_at")
    .eq("plan_id", planId)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[photos] Lista:", error);
    return [];
  }
  if (!data.length) return [];
  const { data: signed, error: signError } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrls(
      data.map((p) => p.storage_path),
      SIGNED_TTL,
    );
  if (signError) console.error("[photos] URLs firmadas:", signError);
  const urlOf = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  return data.flatMap((p) => {
    const url = urlOf.get(p.storage_path);
    return url ? [{ id: p.id, url, userId: p.user_id, createdAt: p.created_at }] : [];
  });
});

/** Portada (primera foto) de varios planes. */
export async function getCoverPhotos(planIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!planIds.length) return out;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_photos")
    .select("plan_id, storage_path, created_at")
    .in("plan_id", planIds)
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[photos] Portadas:", error);
    return out;
  }
  const first = new Map<string, string>();
  for (const p of data) if (!first.has(p.plan_id)) first.set(p.plan_id, p.storage_path);
  if (!first.size) return out;
  const { data: signed } = await supabase.storage
    .from(PHOTO_BUCKET)
    .createSignedUrls([...first.values()], SIGNED_TTL);
  const urlOf = new Map((signed ?? []).map((s) => [s.path, s.signedUrl]));
  for (const [planId, path] of first) {
    const url = urlOf.get(path);
    if (url) out.set(planId, url);
  }
  return out;
}
