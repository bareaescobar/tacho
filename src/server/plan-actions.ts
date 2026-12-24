"use server";

import { revalidatePath } from "next/cache";
import { redirect, RedirectType } from "next/navigation";

import { resolveWhen } from "@/lib/dates";
import { withFlash } from "@/lib/feedback/flash";
import {
  createPlanSchema,
  decodeGuest,
  guestSchema,
  rsvpNoteSchema,
  uniqueGuests,
} from "@/lib/plans/schema";
import { isRsvpAnswer } from "@/lib/plans/status";
import { MAX_CAPACITY, MIN_CAPACITY, parseCapacity } from "@/lib/sport";
import { PHOTO_BUCKET } from "@/lib/photos";
import { getTemplate } from "@/lib/plans/templates";
import { templateModules } from "@/modules/registry";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";
import { attachPlanCrew } from "@/server/crew-actions";

export type CreatePlanState =
  { status: "idle" } | { status: "error"; message: string; field?: "title" | "date" | "time" };

/** Crea el plan (los dos modos envían lo mismo) y abre su ficha. */
export async function createPlan(
  _prev: CreatePlanState,
  formData: FormData,
): Promise<CreatePlanState> {
  const { user } = await getSession();
  if (!user) redirect("/entrar?next=/nuevo");

  const parsed = createPlanSchema.safeParse({
    templateKey: formData.get("templateKey") || undefined,
    title: formData.get("title") ?? "",
    emoji: formData.get("emoji") || undefined,
    when: formData.get("when") || undefined,
    date: formData.get("date") || undefined,
    time: formData.get("time") || undefined,
    guests: formData
      .getAll("guest")
      .map((raw) => decodeGuest(String(raw)))
      .filter((g) => g !== null),
    memberIds: formData.getAll("member").map(String),
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path[0];
    return {
      status: "error",
      message: issue.message,
      field: field === "title" || field === "date" ? field : undefined,
    };
  }
  const v = parsed.data;

  let startsAt: string | null = null;
  let allDay = false;
  if (v.when !== "undecided") {
    const resolved = resolveWhen({ shortcut: v.when, date: v.date, time: v.time });
    if (!resolved)
      return { status: "error", message: "Esa fecha u hora no es válida.", field: "time" };
    startsAt = resolved.startsAt;
    allDay = resolved.allDay;
  }

  const supabase = await createClient();
  const { data: planId, error } = await supabase.rpc("create_plan", {
    p_title: v.title,
    p_emoji: v.emoji || getTemplate(v.templateKey).emoji,
    p_template_key: v.templateKey,
    p_starts_at: startsAt ?? undefined,
    p_all_day: allDay,
    p_guests: uniqueGuests(v.guests),
    p_member_ids: [...new Set(v.memberIds)],
  });
  if (error || !planId) {
    console.error("[plans] create_plan:", error);
    return { status: "error", message: "No hemos podido crear el plan. Inténtalo otra vez." };
  }

  const crewId = String(formData.get("crew") ?? "");
  if (/^[0-9a-f-]{36}$/.test(crewId)) await attachPlanCrew(planId, crewId);
  const capacity = parseCapacity(formData.get("capacity"));
  if (capacity) {
    const { error: capError } = await supabase.rpc("set_plan_capacity", {
      p_plan_id: planId,
      p_max: capacity,
    });
    if (capError) console.error("[plans] set_plan_capacity:", capError);
  }

  // Dónde (opcional): queda como lugar oficial.
  const placeName = String(formData.get("placeName") ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, 120);
  if (placeName) {
    const placeAddress = String(formData.get("placeAddress") ?? "")
      .trim()
      .slice(0, 300);
    const { error: placeError } = await supabase.rpc("add_place", {
      p_plan_id: planId,
      p_name: placeName,
      p_address: placeAddress || undefined,
      p_make_official: true,
    });
    if (placeError) console.error("[plans] add_place al crear:", placeError);
  }

  // Módulos de la plantilla (PLAN.md §5), solo si el tipo se eligió a mano:
  // el deducido del título solo pone el emoji. Si falla, el plan sigue creado.
  // Herramientas de su tipo (elegido o adivinado por el título); luego se cambian en «Añadir al plan».
  const modules = templateModules(v.templateKey);
  for (const key of modules) {
    const { error: modError } = await supabase.rpc("add_module", {
      p_plan_id: planId,
      p_module_key: key,
    });
    if (modError) console.error("[plans] add_module:", key, modError);
  }

  revalidatePath("/");
  // replace: el botón Atrás no vuelve al formulario ya enviado.
  redirect(`/plan/${planId}?nuevo=1`, RedirectType.replace);
}

export type RespondResult = { ok: true; event: string | null } | { ok: false; message: string };

/** Mi respuesta a un plan (Voy / Voy un rato / Quizá / No voy + nota). */
export async function respondToPlan(
  planId: string,
  rsvp: string,
  note?: string,
): Promise<RespondResult> {
  if (!isRsvpAnswer(rsvp)) return { ok: false, message: "Respuesta no válida." };
  const parsedNote = rsvpNoteSchema.safeParse(note);
  if (!parsedNote.success) return { ok: false, message: parsedNote.error.issues[0].message };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("respond_to_plan", {
    p_plan_id: planId,
    p_rsvp: rsvp,
    p_note: parsedNote.data ?? undefined,
  });
  if (error) {
    console.error("[plans] respond_to_plan:", error);
    const closed = error.message?.includes("plan_closed");
    return {
      ok: false,
      message: closed
        ? "Este plan ya no admite respuestas."
        : "No hemos podido guardar tu respuesta. Inténtalo otra vez.",
    };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/");
  return { ok: true, event: data ?? null };
}

export type UpdatePlanState = CreatePlanState;

/** Editar título y fecha (solo organizadores; lo valida la RPC). */
export async function updatePlan(
  _prev: UpdatePlanState,
  formData: FormData,
): Promise<UpdatePlanState> {
  const planId = String(formData.get("planId") ?? "");
  const parsed = createPlanSchema.safeParse({
    title: formData.get("title") ?? "",
    when: formData.get("when") || undefined,
    date: formData.get("date") || undefined,
    time: formData.get("time") || undefined,
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue.path[0];
    return {
      status: "error",
      message: issue.message,
      field: field === "title" || field === "date" ? field : undefined,
    };
  }
  const v = parsed.data;
  let startsAt: string | null = null;
  let allDay = false;
  if (v.when !== "undecided") {
    const resolved = resolveWhen({ shortcut: v.when, date: v.date, time: v.time });
    if (!resolved)
      return { status: "error", message: "Esa fecha u hora no es válida.", field: "time" };
    startsAt = resolved.startsAt;
    allDay = resolved.allDay;
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_plan", {
    p_plan_id: planId,
    p_title: v.title,
    p_starts_at: startsAt ?? undefined,
    p_all_day: allDay,
  });
  if (error) {
    console.error("[plans] update_plan:", error);
    return { status: "error", message: "No hemos podido guardar los cambios. Inténtalo otra vez." };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/");
  redirect(withFlash(`/plan/${planId}`, "guardado"), RedirectType.replace);
}

export type PlanActionResult = { ok: true } | { ok: false; message: string };

/** Cancelar o reactivar un plan. */
export async function setPlanCancelled(
  planId: string,
  cancelled: boolean,
): Promise<PlanActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_plan_cancelled", {
    p_plan_id: planId,
    p_cancelled: cancelled,
  });
  if (error) {
    console.error("[plans] set_plan_cancelled:", error);
    return { ok: false, message: "No hemos podido cambiar el plan. Inténtalo otra vez." };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/");
  return { ok: true };
}

/**
 * Borra del bucket las fotos del plan antes de eliminarlo (las filas se van en
 * cascada, pero los archivos no). Solo si quien llama es quien lo creó.
 */
async function removePlanPhotoFiles(
  supabase: Awaited<ReturnType<typeof createClient>>,
  planId: string,
) {
  const { user } = await getSession();
  const { data: plan } = await supabase
    .from("plans")
    .select("created_by")
    .eq("id", planId)
    .maybeSingle();
  if (!user || plan?.created_by !== user.id) return;
  const { data: photos } = await supabase
    .from("plan_photos")
    .select("storage_path")
    .eq("plan_id", planId);
  const paths = (photos ?? []).map((p) => p.storage_path);
  if (!paths.length) return;
  const { error } = await supabase.storage.from(PHOTO_BUCKET).remove(paths);
  if (error) console.error("[plans] Borrar fotos del plan:", error);
}

/** Eliminar un plan para todos (solo quien lo creó). */
export async function deletePlan(planId: string): Promise<PlanActionResult> {
  const supabase = await createClient();
  await removePlanPhotoFiles(supabase, planId);
  const { error } = await supabase.rpc("delete_plan", { p_plan_id: planId });
  if (error) {
    console.error("[plans] delete_plan:", error);
    return {
      ok: false,
      message: error.message?.includes("not_creator")
        ? "Solo quien creó el plan puede eliminarlo."
        : "No hemos podido eliminar el plan. Inténtalo otra vez.",
    };
  }
  revalidatePath("/");
  redirect("/?eliminado=1");
}

export type AddPeopleState = { status: "idle" } | { status: "error"; message: string };

/** Añadir personas a un plan ya creado (quien organiza). */
export async function addPeople(
  _prev: AddPeopleState,
  formData: FormData,
): Promise<AddPeopleState> {
  const planId = String(formData.get("planId") ?? "");
  const guests = uniqueGuests(
    formData
      .getAll("guest")
      .map((raw) => decodeGuest(String(raw)))
      .filter((g) => g !== null),
  );
  const parsedGuests = guestSchema.array().max(50).safeParse(guests);
  const members = [...new Set(formData.getAll("member").map(String))];
  if (!parsedGuests.success) return { status: "error", message: "Revisa los nombres." };
  if (parsedGuests.data.length + members.length === 0) {
    return { status: "error", message: "Elige o escribe al menos a una persona." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_participants", {
    p_plan_id: planId,
    p_guests: parsedGuests.data,
    p_member_ids: members,
  });
  if (error) {
    console.error("[plans] add_participants:", error);
    return { status: "error", message: "No hemos podido añadirlos. Inténtalo otra vez." };
  }
  revalidatePath(`/plan/${planId}`);
  redirect(withFlash(`/plan/${planId}?invitar=1`, "personas"), RedirectType.replace);
}

/** Quitar a alguien del plan (quien organiza). */
export async function removeParticipant(
  planId: string,
  participantId: string,
): Promise<PlanActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("remove_participant", { p_participant_id: participantId });
  if (error) {
    console.error("[plans] remove_participant:", error);
    return { ok: false, message: "No hemos podido quitarle del plan." };
  }
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

/** Plazas del plan (deporte). `null` = sin límite. */
export async function setPlanCapacity(
  planId: string,
  max: number | null,
): Promise<PlanActionResult> {
  const value = max === null ? null : parseCapacity(max);
  if (max !== null && value === null) {
    return { ok: false, message: `Pon entre ${MIN_CAPACITY} y ${MAX_CAPACITY} plazas.` };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_plan_capacity", {
    p_plan_id: planId,
    // null = sin límite (el tipo generado no lo refleja).
    p_max: value as number,
  });
  if (error) {
    console.error("[plans] set_plan_capacity:", error);
    return { ok: false, message: "No hemos podido guardar las plazas. Inténtalo otra vez." };
  }
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export type EditMemoryState = { status: "idle" } | { status: "error"; message: string };

const MEMORY_ERRORS: Record<string, string> = {
  invalid_title: "El título tiene que tener entre 1 y 80 caracteres.",
  plan_not_done: "Este plan aún no ha terminado: edítalo desde «Editar».",
  not_organizer: "Solo quien organiza puede corregir el recuerdo.",
};

/** Corregir un plan terminado desde el diario: título, sitio y quién fue. */
export async function editMemory(
  _prev: EditMemoryState,
  formData: FormData,
): Promise<EditMemoryState> {
  const planId = String(formData.get("planId") ?? "");
  const title = String(formData.get("title") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  if (!title || title.length > 80) {
    return { status: "error", message: MEMORY_ERRORS.invalid_title };
  }
  const placeName = String(formData.get("placeName") ?? "").slice(0, 120);
  const placeAddress = String(formData.get("placeAddress") ?? "").slice(0, 300);
  const attended = [...new Set(formData.getAll("attended").map(String))];
  const members = [...new Set(formData.getAll("member").map(String))];
  const guests = uniqueGuests(
    formData
      .getAll("guest")
      .map((raw) => decodeGuest(String(raw)))
      .filter((g) => g !== null),
  );
  const parsedGuests = guestSchema.array().max(50).safeParse(guests);
  if (!parsedGuests.success) return { status: "error", message: "Revisa los nombres." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("edit_memory", {
    p_plan_id: planId,
    p_title: title,
    p_place_name: placeName,
    p_place_address: placeAddress,
    p_attended: attended,
    p_new_guests: parsedGuests.data,
    p_new_members: members,
  });
  if (error) {
    console.error("[plans] edit_memory:", error);
    const known = Object.keys(MEMORY_ERRORS).find((k) => error.message?.includes(k));
    return {
      status: "error",
      message: known
        ? MEMORY_ERRORS[known]
        : "No hemos podido guardar los cambios. Inténtalo otra vez.",
    };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath("/diario");
  redirect(withFlash(`/plan/${planId}`, "recuerdo"));
}
