import "server-only";

import { cache } from "react";

import { buildFriends, type Contact, type Friend } from "@/lib/people/contacts";
import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";
import { getKnownPeople } from "@/server/plans";

/** Mi agenda (Amigos), ocultos incluidos. Privada: solo la leo yo. */
export const getMyContacts = cache(async (): Promise<Contact[]> => {
  const { user } = await getSession();
  if (!user || user.isAnonymous) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .select("id, name, phone, linked_user_id, hidden")
    .eq("owner_id", user.id)
    .limit(500);
  if (error) {
    console.error("[contacts] Agenda:", error);
    return [];
  }
  return (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone,
    linkedUserId: c.linked_user_id,
    hidden: c.hidden,
  }));
});

/** Amigos: agenda + gente con cuenta con la que he quedado. */
export const getFriends = cache(async (): Promise<Friend[]> => {
  const [contacts, known] = await Promise.all([getMyContacts(), getKnownPeople(300)]);
  return buildFriends(contacts, known);
});

export async function getContact(id: string): Promise<Contact | null> {
  const contacts = await getMyContacts();
  return contacts.find((c) => c.id === id) ?? null;
}

/** Mi contacto de una persona con cuenta (alias y WhatsApp), si lo tengo. */
export async function getContactForUser(userId: string): Promise<Contact | null> {
  const contacts = await getMyContacts();
  return contacts.find((c) => c.linkedUserId === userId) ?? null;
}

export type ContactPlan = {
  id: string;
  title: string;
  emoji: string | null;
  templateKey: string | null;
  startsAt: string | null;
  status: string;
};

/** Planes míos a los que he invitado a este contacto. */
export async function getContactPlans(contactId: string): Promise<ContactPlan[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_contact_plans", { p_contact_id: contactId });
  if (error) {
    console.error("[contacts] Planes del contacto:", error);
    return [];
  }
  const rows = Array.isArray(data) ? (data as Record<string, unknown>[]) : [];
  return rows.map((r) => ({
    id: String(r.id),
    title: String(r.title ?? ""),
    emoji: typeof r.emoji === "string" ? r.emoji : null,
    templateKey: typeof r.template_key === "string" ? r.template_key : null,
    startsAt: typeof r.starts_at === "string" ? r.starts_at : null,
    status: String(r.status ?? ""),
  }));
}

export type WaTest = { on: boolean; phones: string[] };

/** Modo pruebas de WhatsApp (solo se abren chats con los números permitidos). */
export const getWaTest = cache(async (): Promise<WaTest> => {
  const { user } = await getSession();
  if (!user) return { on: false, phones: [] };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_wa_test");
  if (error || !data || typeof data !== "object" || Array.isArray(data)) {
    if (error) console.error("[contacts] Modo pruebas:", error);
    return { on: false, phones: [] };
  }
  const raw = data as { on?: unknown; phones?: unknown };
  return {
    on: raw.on === true,
    phones: Array.isArray(raw.phones) ? raw.phones.filter((p) => typeof p === "string") : [],
  };
});
