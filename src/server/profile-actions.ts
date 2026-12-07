"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { safeNextPath } from "@/lib/auth/redirect";
import { profileFormSchema } from "@/lib/profile/schema";
import { createClient } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/lib/supabase/types";
import { getSession } from "@/server/auth";

export type ProfileFormState =
  | { status: "idle" }
  | { status: "saved" }
  | {
      status: "error";
      message: string;
      fieldErrors?: Partial<Record<"displayName" | "phone", string>>;
    };

const AVATAR_MAX_BYTES = 1024 * 1024;
const AVATAR_TYPES: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
};

/**
 * Guarda nombre, teléfono y foto. Con `mode=onboarding` marca el perfil
 * como completo y sigue a `next`.
 */
export async function saveProfile(
  _prev: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const { user } = await getSession();
  if (!user) redirect("/entrar");

  const parsed = profileFormSchema.safeParse({
    displayName: formData.get("displayName") ?? "",
    phone: formData.get("phone") ?? "",
  });
  if (!parsed.success) {
    const fieldErrors: Partial<Record<"displayName" | "phone", string>> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if ((key === "displayName" || key === "phone") && !fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return { status: "error", message: "Revisa los campos marcados.", fieldErrors };
  }

  const supabase = await createClient();
  const update: TablesUpdate<"profiles"> = {
    display_name: parsed.data.displayName,
    phone: parsed.data.phone,
  };

  const avatar = formData.get("avatar");
  if (avatar instanceof File && avatar.size > 0) {
    const ext = AVATAR_TYPES[avatar.type];
    if (!ext || avatar.size > AVATAR_MAX_BYTES) {
      return { status: "error", message: "Esa foto no vale: usa una imagen de menos de 1 MB." };
    }
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(path, avatar, { contentType: avatar.type, upsert: false, cacheControl: "31536000" });
    if (uploadError) {
      console.error("[profile] Subida de avatar:", uploadError);
      return { status: "error", message: "No hemos podido subir la foto. Inténtalo otra vez." };
    }
    update.avatar_url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    await removeOldAvatars(supabase, user.id, path);
  } else if (formData.get("removeAvatar") === "1") {
    update.avatar_url = null;
    await removeOldAvatars(supabase, user.id, null);
  }

  const onboarding = formData.get("mode") === "onboarding";
  if (onboarding) update.onboarded_at = new Date().toISOString();

  const { error } = await supabase.from("profiles").update(update).eq("id", user.id);
  if (error) {
    console.error("[profile] Actualización:", error);
    return { status: "error", message: "No hemos podido guardar los cambios. Inténtalo otra vez." };
  }

  revalidatePath("/", "layout");
  if (onboarding) redirect(safeNextPath(String(formData.get("next") ?? "/")));
  return { status: "saved" };
}

/** Borra las fotos anteriores del usuario para no acumular archivos. */
async function removeOldAvatars(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  keep: string | null,
) {
  const { data, error } = await supabase.storage.from("avatars").list(userId, { limit: 100 });
  if (error) {
    console.error("[profile] Listado de avatares:", error);
    return;
  }
  const stale = (data ?? []).map((f) => `${userId}/${f.name}`).filter((p) => p !== keep);
  if (stale.length === 0) return;
  const { error: removeError } = await supabase.storage.from("avatars").remove(stale);
  if (removeError) console.error("[profile] Borrado de avatares antiguos:", removeError);
}
