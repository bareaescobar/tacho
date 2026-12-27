"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { crewSchema } from "@/lib/crews";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";

export type CrewState = { status: "idle" } | { status: "error"; message: string };
export type CrewResult = { ok: true } | { ok: false; message: string };

export async function createCrew(_prev: CrewState, formData: FormData): Promise<CrewState> {
  const parsed = crewSchema.safeParse({
    name: formData.get("name") ?? "",
    emoji: formData.get("emoji") ?? "",
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_crew", {
    p_name: parsed.data.name,
    p_emoji: parsed.data.emoji,
  });
  if (error || !data) {
    console.error("[crews] create_crew:", error);
    return {
      status: "error",
      message: error?.message.includes("account_required")
        ? "Para crear cuadrillas necesitas una cuenta."
        : "No hemos podido crear la cuadrilla. Inténtalo otra vez.",
    };
  }
  const contactIds = formData.getAll("contact").map(String).filter(isUuid);
  const userIds = formData.getAll("user").map(String).filter(isUuid);
  if (contactIds.length || userIds.length) {
    const { error: addError } = await supabase.rpc("add_crew_people", {
      p_crew_id: data,
      p_contact_ids: contactIds,
      p_user_ids: userIds,
    });
    if (addError) console.error("[crews] add_crew_people al crear:", addError);
  }
  revalidatePath("/personas");
  redirect(`/personas/cuadrilla/${data}?nueva=1`);
}

export async function updateCrew(
  crewId: string,
  input: { name: string; emoji: string },
): Promise<CrewResult> {
  const parsed = crewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase.rpc("update_crew", {
    p_crew_id: crewId,
    p_name: parsed.data.name,
    p_emoji: parsed.data.emoji,
  });
  if (error) {
    console.error("[crews] update_crew:", error);
    return { ok: false, message: "No hemos podido guardar los cambios." };
  }
  revalidatePath("/personas");
  revalidatePath(`/personas/cuadrilla/${crewId}`);
  return { ok: true };
}

/** Salir de la cuadrilla (o echar a alguien, si eres admin). */
export async function removeCrewMember(crewId: string, userId: string): Promise<CrewResult> {
  const { user } = await getSession();
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_crew_member", {
    p_crew_id: crewId,
    p_user_id: userId,
  });
  if (error) {
    console.error("[crews] remove_crew_member:", error);
    return { ok: false, message: "No hemos podido hacerlo. Inténtalo otra vez." };
  }
  revalidatePath("/personas");
  if (userId === user?.id) redirect("/personas");
  revalidatePath(`/personas/cuadrilla/${crewId}`);
  return { ok: true };
}

export async function joinCrew(token: string): Promise<CrewResult> {
  const { user } = await getSession();
  if (!user || user.isAnonymous) redirect(`/entrar?next=${encodeURIComponent(`/c/${token}`)}`);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_crew", { p_token: token });
  if (error || !data) {
    console.error("[crews] join_crew:", error);
    return {
      ok: false,
      message: error?.message.includes("crew_full")
        ? "Esta cuadrilla está llena."
        : "Este enlace ya no vale. Pide uno nuevo.",
    };
  }
  revalidatePath("/personas");
  redirect(`/personas/cuadrilla/${data}`);
}

/** Vincula el plan recién creado a la cuadrilla elegida. */
export async function attachPlanCrew(planId: string, crewId: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_plan_crew", { p_plan_id: planId, p_crew_id: crewId });
  if (error) console.error("[crews] set_plan_crew:", error);
}

const isUuid = (v: string) => /^[0-9a-f-]{36}$/i.test(v);

/** Añadir gente de Amigos a la cuadrilla (con cuenta → miembro; sin cuenta → invitado). */
export async function addCrewPeople(
  crewId: string,
  people: { contactIds: string[]; userIds: string[] },
): Promise<CrewResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_crew_people", {
    p_crew_id: crewId,
    p_contact_ids: people.contactIds.filter(isUuid),
    p_user_ids: people.userIds.filter(isUuid),
  });
  if (error) {
    console.error("[crews] add_crew_people:", error);
    return {
      ok: false,
      message: error.message.includes("too_many")
        ? "Son demasiadas personas de golpe."
        : "Ojú, no hemos podido añadirlos. ¿Lo intentamos otra vez?",
    };
  }
  revalidatePath(`/personas/cuadrilla/${crewId}`);
  revalidatePath("/personas");
  return { ok: true };
}

/** Quitar a alguien sin cuenta de la cuadrilla. */
export async function removeCrewGuest(crewId: string, guestId: string): Promise<CrewResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_crew_guest", { p_guest_id: guestId });
  if (error) {
    console.error("[crews] remove_crew_guest:", error);
    return { ok: false, message: "No hemos podido quitarlo. Inténtalo otra vez." };
  }
  revalidatePath(`/personas/cuadrilla/${crewId}`);
  return { ok: true };
}

/** «Premio Plantón» en el resumen del año de la cuadrilla (solo admin). */
export async function setCrewPlanton(crewId: string, enabled: boolean): Promise<{ ok: boolean }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_crew_planton", {
    p_crew_id: crewId,
    p_enabled: enabled,
  });
  if (error) {
    console.error("[crews] Premio Plantón:", error);
    return { ok: false };
  }
  revalidatePath("/resumen", "layout");
  return { ok: true };
}
