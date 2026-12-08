"use client";

import { BookUser } from "lucide-react";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import type { Guest } from "@/lib/plans/names";
import { normalizePhone } from "@/lib/profile/phone";

type ContactInfo = { name?: string[]; tel?: string[] };
type ContactsManager = {
  select: (props: ("name" | "tel")[], opts?: { multiple?: boolean }) => Promise<ContactInfo[]>;
};

function getContacts(): ContactsManager | null {
  if (typeof navigator === "undefined") return null;
  const c = (navigator as Navigator & { contacts?: ContactsManager }).contacts;
  return c && typeof c.select === "function" ? c : null;
}

const subscribe = () => () => {};

/**
 * Elegir de la agenda con la Contact Picker API (Chrome en Android).
 * En iPhone y PC no existe: no se muestra y queda "Añadir por nombre".
 */
export function ContactsButton({ onPick }: { onPick: (guests: Guest[]) => void }) {
  const supported = useSyncExternalStore(
    subscribe,
    () => getContacts() !== null,
    () => false,
  );
  if (!supported) return null;

  async function pick() {
    try {
      const contacts = await getContacts()!.select(["name", "tel"], { multiple: true });
      const guests: Guest[] = [];
      for (const c of contacts) {
        const name = c.name?.find((n) => n.trim())?.trim();
        if (!name) continue;
        const phone = c.tel?.map((t) => normalizePhone(t)).find((t) => t !== null) ?? null;
        guests.push({ name: name.slice(0, 40), phone });
      }
      if (guests.length) onPick(guests);
    } catch (error) {
      // Cancelar el selector también llega aquí.
      console.error("[contacts] Selector de contactos:", error);
    }
  }

  return (
    <Button type="button" variant="outline" size="lg" className="w-full" onClick={pick}>
      <BookUser aria-hidden />
      Elegir de mis contactos
    </Button>
  );
}
