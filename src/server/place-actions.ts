"use server";

import { revalidatePath } from "next/cache";
import { withFlash } from "@/lib/feedback/flash";
import { RedirectType, redirect } from "next/navigation";

import { guessKeyInfoIcon, keyInfoHref, toKeyInfoIcon } from "@/lib/plans/key-info";
import { keyInfoFormSchema, placeFormSchema } from "@/lib/plans/place-schema";
import { resolveWhen } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export type FormState =
  { status: "idle" } | { status: "saved" } | { status: "error"; message: string };
export type ActionResult = { ok: true } | { ok: false; message: string };

const friendly = (scope: string, error: { message?: string }) => {
  console.error(`[places] ${scope}:`, error);
  if (error.message?.includes("not_organizer") || error.message?.includes("not_allowed")) {
    return "Solo quien organiza puede hacer eso.";
  }
  if (error.message?.includes("plan_closed")) return "Este plan ya no admite cambios.";
  return "No hemos podido guardarlo. Inténtalo otra vez.";
};

/** Añadir un lugar (pegando un enlace o escribiendo nombre y dirección). */
export async function addPlace(_prev: FormState, formData: FormData): Promise<FormState> {
  const planId = String(formData.get("planId") ?? "");
  const parsed = placeFormSchema.safeParse({
    name: formData.get("name") ?? "",
    address: formData.get("address") ?? undefined,
    mapsUrl: formData.get("mapsUrl") ?? undefined,
    lat: formData.get("lat") ?? undefined,
    lng: formData.get("lng") ?? undefined,
    kind: formData.get("kind") || undefined,
    notes: formData.get("notes") ?? undefined,
    makeOfficial: formData.get("makeOfficial") === "on",
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const v = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_place", {
    p_plan_id: planId,
    p_name: v.name,
    p_address: v.address ?? undefined,
    p_lat: v.lat ?? undefined,
    p_lng: v.lng ?? undefined,
    p_maps_url: v.mapsUrl ?? undefined,
    p_kind: v.kind,
    p_notes: v.notes ?? undefined,
    p_make_official: v.makeOfficial,
  });
  if (error) return { status: "error", message: friendly("add_place", error) };
  revalidatePath(`/plan/${planId}`);
  redirect(withFlash(`/plan/${planId}`, "lugar"), RedirectType.replace);
}

export async function setOfficialPlace(planId: string, placeId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_official_place", { p_place_id: placeId });
  if (error) return { ok: false, message: friendly("set_official_place", error) };
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function deletePlace(planId: string, placeId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_place", { p_place_id: placeId });
  if (error) return { ok: false, message: friendly("delete_place", error) };
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

/** Añadir info clave (solo quien organiza). */
export async function addKeyInfo(_prev: FormState, formData: FormData): Promise<FormState> {
  const planId = String(formData.get("planId") ?? "");
  const parsed = keyInfoFormSchema.safeParse({
    label: formData.get("label") ?? "",
    value: formData.get("value") ?? "",
    icon: formData.get("icon") || undefined,
  });
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };
  const { label, value, icon } = parsed.data;

  const supabase = await createClient();
  const { error } = await supabase.rpc("add_key_info", {
    p_plan_id: planId,
    p_label: label,
    p_value: value,
    p_icon: icon ? toKeyInfoIcon(icon) : guessKeyInfoIcon(label),
    p_is_link: keyInfoHref(value) !== null,
  });
  if (error) return { status: "error", message: friendly("add_key_info", error) };
  revalidatePath(`/plan/${planId}`);
  return { status: "saved" };
}

export async function deleteKeyInfo(planId: string, id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_key_info", { p_id: id });
  if (error) return { ok: false, message: friendly("delete_key_info", error) };
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

/** Itinerario: subir (-1) o bajar (+1) una parada. */
export async function moveStop(
  planId: string,
  placeId: string,
  direction: -1 | 1,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("move_stop", {
    p_place_id: placeId,
    p_direction: direction,
  });
  if (error) return { ok: false, message: friendly("move_stop", error) };
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

/** Itinerario: hora de una parada ("HH:mm" el día del plan; vacío = sin hora). */
export async function setStopTime(
  planId: string,
  placeId: string,
  time: string,
  planDay: string,
): Promise<ActionResult> {
  const resolved = time ? resolveWhen({ shortcut: "date", date: planDay, time }) : null;
  if (time && !resolved) return { ok: false, message: "Hora no válida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_stop_time", {
    p_place_id: placeId,
    // null = sin hora (el tipo generado no lo refleja).
    p_visit_at: (resolved?.startsAt ?? null) as string,
  });
  if (error) return { ok: false, message: friendly("set_stop_time", error) };
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}
