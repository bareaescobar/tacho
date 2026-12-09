"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { withFlash } from "@/lib/feedback/flash";
import { friendHref } from "@/lib/people/contacts";
import { normalizePhone } from "@/lib/profile/phone";
import { createClient } from "@/lib/supabase/server";

const ERRORS: Record<string, string> = {
  account_required: "Para guardar amigos necesitas una cuenta.",
  invalid_name: "Ponle un nombre.",
  invalid_phone: "Ese número no parece un móvil. Prueba con +34 600 11 22 33.",
  not_allowed: "No puedes hacer eso con esta persona.",
  not_found: "Ese contacto ya no existe.",
  different_people: "Son dos personas con cuenta distintas: no se pueden fusionar.",
};

function friendly(error: { message?: string } | null, fallback: string): string {
  const key = Object.keys(ERRORS).find((k) => error?.message?.includes(k));
  return key ? ERRORS[key] : fallback;
}

function refresh() {
  revalidatePath("/personas", "layout");
  revalidatePath("/nuevo");
}

export type ContactFormState =
  { status: "idle" } | { status: "error"; message: string; field?: "name" | "phone" };

/** Crear o editar un amigo (nombre y WhatsApp). */
export async function saveContact(
  _prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState> {
  const id = String(formData.get("contactId") ?? "") || null;
  const userId = String(formData.get("userId") ?? "") || null;
  const name = String(formData.get("name") ?? "")
    .trim()
    .replace(/\s+/g, " ");
  const rawPhone = String(formData.get("phone") ?? "").trim();
  if (!name || name.length > 40) {
    return { status: "error", message: "Ponle un nombre (hasta 40 letras).", field: "name" };
  }
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  if (rawPhone && !phone) {
    return { status: "error", message: ERRORS.invalid_phone, field: "phone" };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_contact", {
    p_id: id as string,
    p_name: name,
    p_phone: phone as string,
    p_linked_user_id: userId as string,
  });
  if (error || !data) {
    console.error("[contacts] save_contact:", error);
    return {
      status: "error",
      message: friendly(error, "Ojú, no se ha podido guardar. ¿Lo intentamos otra vez?"),
    };
  }
  refresh();
  redirect(withFlash(friendHref({ contactId: data, userId }), "amigo"));
}

export type ContactActionResult = { ok: true; href: string } | { ok: false; message: string };

/** Fusionar `fromId` en otro contacto o en la ficha de alguien con cuenta. */
export async function mergeContact(
  fromId: string,
  into: { contactId: string | null; userId: string | null },
): Promise<ContactActionResult> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("merge_contacts", {
    p_from: fromId,
    p_into: into.contactId as string,
    p_into_user: into.userId as string,
  });
  if (error || !data) {
    console.error("[contacts] merge_contacts:", error);
    return {
      ok: false,
      message: friendly(error, "No se han podido fusionar. Inténtalo otra vez."),
    };
  }
  refresh();
  const { data: merged } = await supabase
    .from("contacts")
    .select("linked_user_id")
    .eq("id", data)
    .maybeSingle();
  return {
    ok: true,
    href: withFlash(
      friendHref({ contactId: data, userId: merged?.linked_user_id ?? into.userId }),
      "fusionado",
    ),
  };
}

/** Quitar de Amigos. Los planes no cambian. */
export async function deleteContact(target: {
  contactId: string | null;
  userId: string | null;
}): Promise<ContactActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_contact", {
    p_id: target.contactId as string,
    p_user_id: target.userId as string,
  });
  if (error) {
    console.error("[contacts] delete_contact:", error);
    return { ok: false, message: friendly(error, "No se ha podido quitar. Inténtalo otra vez.") };
  }
  refresh();
  return { ok: true, href: withFlash("/personas", "quitado") };
}

/** Modo pruebas de WhatsApp: activar y números permitidos. */
export async function setWaTest(on: boolean, rawPhones: string[]): Promise<ContactActionResult> {
  const phones: string[] = [];
  for (const raw of rawPhones.map((p) => p.trim()).filter(Boolean)) {
    const phone = normalizePhone(raw);
    if (!phone) return { ok: false, message: `«${raw}» no parece un móvil.` };
    if (!phones.includes(phone)) phones.push(phone);
  }
  if (phones.length > 5) return { ok: false, message: "Como mucho, cinco números." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_wa_test", { p_on: on, p_phones: phones });
  if (error) {
    console.error("[contacts] set_wa_test:", error);
    return { ok: false, message: "No se ha podido guardar. Inténtalo otra vez." };
  }
  revalidatePath("/", "layout");
  return { ok: true, href: "/perfil" };
}
