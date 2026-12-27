import type { Rsvp } from "@/lib/plans/status";

/**
 * Deporte (PLAN.md §6.6, H13): plazas, suplentes y "falta uno".
 * Misma regla que respond_to_plan / _fill_spots en SQL.
 */

export const CAPACITY_PRESETS = [
  { label: "Pádel", value: 4 },
  { label: "Tenis", value: 2 },
  { label: "Fútbol sala", value: 10 },
  { label: "Fútbol 7", value: 14 },
  { label: "Baloncesto", value: 10 },
] as const;

export const MIN_CAPACITY = 2;
export const MAX_CAPACITY = 100;

export type SeatPerson = {
  id: string;
  rsvp: Rsvp;
  isSubstitute: boolean;
  respondedAt: string | null;
};

const attending = (rsvp: Rsvp) => rsvp === "going" || rsvp === "partial";

const byResponse = (a: SeatPerson, b: SeatPerson) =>
  (a.respondedAt ?? "").localeCompare(b.respondedAt ?? "") || a.id.localeCompare(b.id);

export type Capacity = {
  max: number;
  /** Los que juegan (van y no son suplentes). */
  playing: number;
  /** Plazas libres. */
  missing: number;
  full: boolean;
  /** Suplentes por orden de llegada. */
  substitutes: string[];
};

export function capacity<T extends SeatPerson>(
  people: readonly T[],
  max: number | null,
): Capacity | null {
  if (!max) return null;
  const playing = people.filter((p) => attending(p.rsvp) && !p.isSubstitute).length;
  const substitutes = people
    .filter((p) => attending(p.rsvp) && p.isSubstitute)
    .sort(byResponse)
    .map((p) => p.id);
  const missing = Math.max(0, max - playing);
  return { max, playing, missing, full: missing === 0, substitutes };
}

/** ¿Entra como suplente quien acaba de decir "Voy"? */
export function joinsAsSubstitute(
  people: readonly SeatPerson[],
  max: number | null,
  personId: string,
): boolean {
  if (!max) return false;
  const others = people.filter((p) => p.id !== personId && attending(p.rsvp) && !p.isSubstitute);
  return others.length >= max;
}

/** Suplentes que suben a titulares cuando quedan huecos (por orden de llegada). */
export function promotions(people: readonly SeatPerson[], max: number | null): string[] {
  const c = capacity(people, max);
  if (!c || c.missing === 0) return [];
  return c.substitutes.slice(0, c.missing);
}

/** "3/4 · falta uno", "4/4 · completo", "2/4 · faltan dos". */
export function capacityLabel(c: Capacity): string {
  const head = `${c.playing}/${c.max}`;
  if (c.full) return `${head} · completo`;
  return `${head} · ${missingLabel(c.missing)}`;
}

const NUMBERS = [
  "cero",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
  "diez",
];

export function missingLabel(missing: number): string {
  const n = NUMBERS[missing] ?? String(missing);
  return missing === 1 ? "falta uno" : `faltan ${n}`;
}

export function parseCapacity(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(n) || n < MIN_CAPACITY || n > MAX_CAPACITY) return null;
  return Math.trunc(n);
}
