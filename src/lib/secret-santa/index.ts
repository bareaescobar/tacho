/**
 * Amigo invisible (PLAN.md §6.11): reglas puras. El sorteo de verdad lo hace
 * la base de datos (`draw_secret_santa`); esto valida y avisa antes de sortear.
 */

export type SantaPerson = { id: string; userId: string | null; rsvp: string };
export type Exclusion = readonly [string, string];

/** Entran los del plan con cuenta que no han dicho «No voy». */
export function santaPool(people: readonly SantaPerson[]): string[] {
  return people.filter((p) => p.userId && p.rsvp !== "not_going").map((p) => p.id);
}

/** Personas sin cuenta todavía: tienen que abrir su enlace para entrar. */
export function santaMissing(people: readonly SantaPerson[]): string[] {
  return people.filter((p) => !p.userId && p.rsvp !== "not_going").map((p) => p.id);
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

/** Reparto válido: cada uno regala a uno, nadie a sí mismo, nadie a su excluido. */
export function isValidDraw(
  ids: readonly string[],
  draw: ReadonlyMap<string, string>,
  exclusions: readonly Exclusion[] = [],
): boolean {
  const banned = new Set(exclusions.map(([a, b]) => pairKey(a, b)));
  const receivers = new Set(draw.values());
  return (
    draw.size === ids.length &&
    receivers.size === ids.length &&
    ids.every((g) => {
      const r = draw.get(g);
      return !!r && r !== g && ids.includes(r) && !banned.has(pairKey(g, r));
    })
  );
}

/**
 * Busca un reparto con `random` (inyectable en tests). Vuelta atrás con orden
 * aleatorio: si no hay ninguno posible, devuelve null.
 */
export function drawSecretSanta(
  ids: readonly string[],
  exclusions: readonly Exclusion[] = [],
  random: () => number = Math.random,
): Map<string, string> | null {
  if (ids.length < 3) return null;
  const banned = new Set(exclusions.map(([a, b]) => pairKey(a, b)));
  const shuffle = (xs: string[]) => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const result = new Map<string, string>();
  const used = new Set<string>();
  const go = (i: number): boolean => {
    if (i === ids.length) return true;
    const giver = ids[i];
    for (const r of shuffle([...ids])) {
      if (r === giver || used.has(r) || banned.has(pairKey(giver, r))) continue;
      result.set(giver, r);
      used.add(r);
      if (go(i + 1)) return true;
      result.delete(giver);
      used.delete(r);
    }
    return false;
  };
  return go(0) ? result : null;
}

/** ¿Se puede sortear con esta gente y estas exclusiones? */
export function canDraw(ids: readonly string[], exclusions: readonly Exclusion[] = []): boolean {
  return drawSecretSanta(ids, exclusions, () => 0) !== null;
}
