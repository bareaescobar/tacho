/** Quita nombres repetidos (sin distinguir mayúsculas ni tildes). */
export function uniqueNames(names: readonly string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const name of names) {
    const key = name
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLocaleLowerCase("es-ES")
      .trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(name.trim());
  }
  return out;
}

export type Guest = { name: string; phone: string | null };

/** Clave para comparar nombres sin tildes ni mayúsculas. */
export function nameKey(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("es-ES");
}

/**
 * Invitados de otros planes que ofrecer como atajo: sin repetir y sin los que
 * ya tienen cuenta con ese mismo nombre (esos salen como "con quien has quedado").
 */
export function pastGuestSuggestions(
  past: readonly Guest[],
  knownNames: readonly string[],
): Guest[] {
  const known = new Set(knownNames.map(nameKey));
  return uniqueGuests(past).filter((g) => !known.has(nameKey(g.name)));
}

/** ¿Este invitado ya está en la lista? */
export function hasGuest(guests: readonly Guest[], name: string): boolean {
  const key = nameKey(name);
  return guests.some((g) => nameKey(g.name) === key);
}

/** Quita invitados repetidos por nombre; si uno repetido trae teléfono, se conserva. */
export function uniqueGuests(guests: readonly Guest[]): Guest[] {
  const byKey = new Map<string, Guest>();
  for (const g of guests) {
    const name = g.name.trim().replace(/\s+/g, " ");
    const key = name
      .normalize("NFD")
      .replace(/\p{Diacritic}/gu, "")
      .toLocaleLowerCase("es-ES");
    if (!key) continue;
    const prev = byKey.get(key);
    if (!prev) byKey.set(key, { name, phone: g.phone });
    else if (!prev.phone && g.phone) prev.phone = g.phone;
  }
  return [...byKey.values()];
}

/** Codifica un invitado para un campo oculto de formulario. */
export const encodeGuest = (g: Guest) => JSON.stringify({ name: g.name, phone: g.phone });

export function decodeGuest(raw: string): Guest | null {
  try {
    const v = JSON.parse(raw) as unknown;
    if (v && typeof v === "object" && typeof (v as Guest).name === "string") {
      const phone = (v as Guest).phone;
      return { name: (v as Guest).name, phone: typeof phone === "string" && phone ? phone : null };
    }
  } catch {
    // Compatibilidad: un nombre suelto.
  }
  return raw.trim() ? { name: raw, phone: null } : null;
}
