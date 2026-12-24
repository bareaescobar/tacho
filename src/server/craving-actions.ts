"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { cravingSchema, resolveCravingTime } from "@/lib/cravings";
import { createClient } from "@/lib/supabase/server";

export type CravingFormState = { status: "idle" } | { status: "error"; message: string };
export type CravingResult = { ok: true; planId: string | null } | { ok: false; message: string };

export async function createCraving(
  _prev: CravingFormState,
  formData: FormData,
): Promise<CravingFormState> {
  const parsed = cravingSchema.safeParse({
    emoji: formData.get("emoji") ?? undefined,
    what: formData.get("what") ?? "",
    where: formData.get("where") ?? "",
    time: formData.get("time") ?? "",
    crewId: formData.get("crew") ?? "",
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const startsAt = resolveCravingTime(parsed.data.time);
  if (!startsAt) return { status: "error", message: "Elige una hora de las próximas 12 horas." };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_craving", {
    // Los tipos generados no marcan los argumentos como opcionales: null es válido.
    p_crew_id: parsed.data.crewId as string,
    p_emoji: parsed.data.emoji,
    p_what: parsed.data.what,
    p_where: parsed.data.where,
    p_starts_at: startsAt.toISOString(),
    p_user_ids: formData.getAll("user").map(String).filter(isUuid).slice(0, 50),
  });
  if (error || !data) {
    console.error("[cravings] create_craving:", error);
    const msg = error?.message ?? "";
    return {
      status: "error",
      message: msg.includes("too_many")
        ? "Ya tienes tres en marcha. Espera a que pasen."
        : msg.includes("account_required")
          ? "Para esto necesitas una cuenta."
          : "No hemos podido hacerlo. Inténtalo otra vez.",
    };
  }
  revalidatePath("/");
  // Amigos sin cuenta: en la ficha salen para avisarles por WhatsApp.
  const notify = formData.getAll("contact").map(String).filter(isUuid).slice(0, 30);
  redirect(`/me-apetece/${data}?nuevo=1${notify.length ? `&avisar=${notify.join(",")}` : ""}`);
}

const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

export async function joinCraving(id: string): Promise<CravingResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_craving", { p_craving_id: id });
  if (error) {
    console.error("[cravings] join_craving:", error);
    return {
      ok: false,
      message: error.message.includes("craving_closed")
        ? "Llegas tarde: esto ya ha caducado."
        : "No hemos podido hacerlo. Inténtalo otra vez.",
    };
  }
  revalidatePath("/");
  revalidatePath(`/me-apetece/${id}`);
  return { ok: true, planId: data ?? null };
}

export async function leaveCraving(id: string): Promise<CravingResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_craving", { p_craving_id: id });
  if (error) {
    console.error("[cravings] leave_craving:", error);
    return { ok: false, message: "No hemos podido hacerlo. Inténtalo otra vez." };
  }
  revalidatePath("/");
  revalidatePath(`/me-apetece/${id}`);
  return { ok: true, planId: null };
}
