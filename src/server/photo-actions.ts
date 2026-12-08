"use server";

import { revalidatePath } from "next/cache";

import { isOwnPhotoPath, PHOTO_BUCKET, PHOTO_MAX_PER_UPLOAD } from "@/lib/photos";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";

export type PhotoResult = { ok: true } | { ok: false; message: string };

const ERRORS: Record<string, string> = {
  plan_closed: "Este plan está cancelado.",
  too_many: "El álbum está lleno (máximo 200 fotos).",
  missing_file: "Alguna foto no ha llegado a subirse. Prueba otra vez.",
  forbidden: "Solo quien la subió o quien organiza puede quitarla.",
};

function fail(error: { message?: string }, fallback: string): PhotoResult {
  console.error("[photos]", error);
  const key = Object.keys(ERRORS).find((k) => error.message?.includes(k));
  return { ok: false, message: key ? ERRORS[key] : fallback };
}

/** Registra fotos que el cliente ya ha subido al bucket. */
export async function registerPhotos(planId: string, paths: string[]): Promise<PhotoResult> {
  const { user } = await getSession();
  if (!user) return { ok: false, message: "Tienes que entrar para subir fotos." };
  if (!paths.length || paths.length > PHOTO_MAX_PER_UPLOAD) {
    return { ok: false, message: `Sube entre 1 y ${PHOTO_MAX_PER_UPLOAD} fotos cada vez.` };
  }
  if (!paths.every((p) => isOwnPhotoPath(p, planId, user.id))) {
    return { ok: false, message: "Ojú, algo ha fallado. ¿Lo intentamos otra vez?" };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_plan_photos", { p_plan_id: planId, p_paths: paths });
  if (error) {
    // Si no se registran, que no se queden huérfanas en el bucket.
    await supabase.storage.from(PHOTO_BUCKET).remove(paths);
    return fail(error, "No hemos podido guardar las fotos. Inténtalo otra vez.");
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/diario");
  return { ok: true };
}

export async function deletePhoto(planId: string, photoId: string): Promise<PhotoResult> {
  const supabase = await createClient();
  const { data: path, error } = await supabase.rpc("delete_plan_photo", { p_photo_id: photoId });
  if (error) return fail(error, "No hemos podido quitar la foto.");
  if (path) {
    const { error: rmError } = await supabase.storage.from(PHOTO_BUCKET).remove([path]);
    if (rmError) console.error("[photos] Borrar archivo:", rmError);
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/diario");
  return { ok: true };
}
