import { z } from "zod";

/**
 * Coches (PLAN.md §4, H15): quién lleva a quién.
 * Lógica pura; misma regla que add_car_ride / join_car_ride en SQL.
 */

export const MAX_SEATS = 8;

export const rideSchema = z.object({
  seats: z.coerce
    .number({ message: "¿Cuántas plazas libres?" })
    .int()
    .min(1, "Al menos 1 plaza libre.")
    .max(MAX_SEATS, `Como mucho ${MAX_SEATS}.`),
  from: z
    .string()
    .optional()
    .transform((v) => (v ?? "").trim().replace(/\s+/g, " "))
    .pipe(z.string().max(80, "Máximo 80 caracteres.")),
  time: z
    .string()
    .optional()
    .transform((v) => (v ?? "").trim())
    .pipe(
      z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora no válida.")]),
    ),
});

export type Ride = { id: string; driverId: string; seats: number; passengerIds: string[] };

export function freeSeats(ride: Ride): number {
  return Math.max(0, ride.seats - ride.passengerIds.length);
}

/** Quien va al plan y aún no tiene coche (ni conduce ni va de pasajero). */
export function withoutRide<T extends { id: string; attending: boolean }>(
  people: readonly T[],
  rides: readonly Ride[],
): T[] {
  const placed = new Set(rides.flatMap((r) => [r.driverId, ...r.passengerIds]));
  return people.filter((p) => p.attending && !placed.has(p.id));
}

export type RideTotals = { cars: number; seats: number; taken: number; free: number };

export function rideTotals(rides: readonly Ride[]): RideTotals {
  const seats = rides.reduce((n, r) => n + r.seats, 0);
  const taken = rides.reduce((n, r) => n + Math.min(r.seats, r.passengerIds.length), 0);
  return { cars: rides.length, seats, taken, free: seats - taken };
}

/** Plan del coche en el que voy (como conductor o pasajero). */
export function myRide(
  rides: readonly Ride[],
  me: string | null,
): { ride: Ride; driving: boolean } | null {
  if (!me) return null;
  for (const ride of rides) {
    if (ride.driverId === me) return { ride, driving: true };
    if (ride.passengerIds.includes(me)) return { ride, driving: false };
  }
  return null;
}

/** Texto para WhatsApp: "🚗 Ana (desde Triana, 18:00): Luis, Eva · 1 libre". */
export function ridesLines(
  rides: readonly (Ride & { from?: string | null; time?: string | null })[],
  nameOf: (id: string) => string,
): string[] {
  return rides.map((r) => {
    const extra = [r.from ? `desde ${r.from}` : null, r.time].filter(Boolean).join(", ");
    const passengers = r.passengerIds.map(nameOf).join(", ") || "nadie aún";
    const free = freeSeats(r);
    return `🚗 ${nameOf(r.driverId)}${extra ? ` (${extra})` : ""}: ${passengers}${
      free ? ` · ${free} ${free === 1 ? "libre" : "libres"}` : ""
    }`;
  });
}
