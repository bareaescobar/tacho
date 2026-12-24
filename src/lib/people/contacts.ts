import { nameKey } from "@/lib/plans/names";

/**
 * Amigos: la agenda privada de cada uno (contactos que se crean al invitar)
 * junto con la gente con cuenta con la que ya has quedado. Lógica pura.
 */

export type Contact = {
  id: string;
  name: string;
  phone: string | null;
  linkedUserId: string | null;
  hidden: boolean;
};

export type KnownProfile = { id: string; name: string; avatarUrl: string | null };

export type Friend = {
  /** Clave estable para listas: `c:<contactId>` o `u:<userId>`. */
  key: string;
  name: string;
  phone: string | null;
  avatarUrl: string | null;
  contactId: string | null;
  /** Persona con cuenta (tiene ficha con estadísticas). */
  userId: string | null;
  href: string;
};

export function friendHref(f: { contactId: string | null; userId: string | null }): string {
  if (f.userId) return `/personas/${f.userId}`;
  return `/personas/contacto/${f.contactId}`;
}

/** Une mis contactos con la gente con cuenta conocida, sin duplicados ni ocultos. */
export function buildFriends(contacts: Contact[], known: KnownProfile[]): Friend[] {
  const profiles = new Map(known.map((p) => [p.id, p]));
  const linked = new Set<string>();
  const out: Friend[] = [];

  for (const c of contacts) {
    if (c.linkedUserId) linked.add(c.linkedUserId);
    if (c.hidden) continue;
    const profile = c.linkedUserId ? profiles.get(c.linkedUserId) : undefined;
    const userId = c.linkedUserId;
    out.push({
      key: `c:${c.id}`,
      name: c.name,
      phone: c.phone,
      avatarUrl: profile?.avatarUrl ?? null,
      contactId: c.id,
      userId,
      href: friendHref({ contactId: c.id, userId }),
    });
  }
  for (const p of known) {
    if (linked.has(p.id)) continue;
    out.push({
      key: `u:${p.id}`,
      name: p.name,
      phone: null,
      avatarUrl: p.avatarUrl,
      contactId: null,
      userId: p.id,
      href: friendHref({ contactId: null, userId: p.id }),
    });
  }
  return out.sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" }));
}

/** ¿Pueden fusionarse? Dos personas con cuenta distintas, nunca. */
export function canMerge(a: Friend, b: Friend): boolean {
  if (a.key === b.key) return false;
  if (!a.contactId && !b.contactId) return false;
  return !(a.userId && b.userId && a.userId !== b.userId);
}

/** Posibles duplicados: mismo nombre (sin tildes ni mayúsculas) o mismo teléfono. */
export function likelyDuplicates(friend: Friend, all: Friend[]): Friend[] {
  const key = nameKey(friend.name);
  const first = key.split(" ")[0];
  return all.filter((o) => {
    if (!canMerge(friend, o)) return false;
    if (friend.phone && o.phone === friend.phone) return true;
    const other = nameKey(o.name);
    return (
      other === key ||
      (other.split(" ")[0] === first && (!other.includes(" ") || !key.includes(" ")))
    );
  });
}

/** Cuántos amigos tienen alguna pareja sospechosa (para el aviso de la lista). */
export function countDuplicates(all: Friend[]): number {
  return all.filter((f) => likelyDuplicates(f, all).length > 0).length;
}

export type MergeStep = {
  /** Contacto que desaparece. */
  fromContactId: string;
  /** Con quién se queda: su contacto o, si aún no lo tiene, la persona con cuenta. */
  into: { contactId: string | null; userId: string | null };
};

/**
 * Cómo fusionar a `other` con la ficha que estoy viendo (`self`). Se queda la
 * persona con cuenta si la hay y, si no, la ficha actual (con su nombre).
 */
export function mergeStep(self: Friend, other: Friend): MergeStep | null {
  if (!canMerge(self, other)) return null;
  const keep = (f: Friend) => ({ contactId: f.contactId, userId: f.contactId ? null : f.userId });
  if (other.userId && !self.userId) {
    return { fromContactId: self.contactId!, into: keep(other) };
  }
  if (!other.contactId) return null;
  return { fromContactId: other.contactId, into: keep(self) };
}

/** Amigo listo para elegirlo en un selector (sin el teléfono, solo si lo tiene). */
export type PickableFriend = {
  key: string;
  name: string;
  avatarUrl: string | null;
  contactId: string | null;
  userId: string | null;
  hasPhone: boolean;
};

export function toPickable(f: Friend): PickableFriend {
  return {
    key: f.key,
    name: f.name,
    avatarUrl: f.avatarUrl,
    contactId: f.contactId,
    userId: f.userId,
    hasPhone: !!f.phone,
  };
}

/** Amigos que aún no están en la cuadrilla (ni como miembro ni como invitado). */
export function friendsOutsideCrew(
  friends: readonly Friend[],
  memberIds: readonly string[],
  guestNames: readonly string[],
): Friend[] {
  const members = new Set(memberIds);
  const guests = new Set(guestNames.map(nameKey));
  return friends.filter((f) => (f.userId ? !members.has(f.userId) : !guests.has(nameKey(f.name))));
}
