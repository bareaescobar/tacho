/** Bote para regalo colectivo (H19). Lógica pura. */

export type PotPerson = { id: string; name: string; rsvp: string };

export type PotSummary<T extends PotPerson = PotPerson> = {
  /** Quienes ponen dinero: los que no han dicho «No voy», sin el del cumple. */
  contributors: T[];
  paid: T[];
  pending: T[];
  collectedCents: number;
  goalCents: number | null;
  /** 0–100. */
  progress: number;
};

export function potSummary<T extends PotPerson>({
  people,
  honoreeId,
  paidIds,
  perPersonCents,
}: {
  people: T[];
  honoreeId: string | null;
  paidIds: Iterable<string>;
  perPersonCents: number | null;
}): PotSummary<T> {
  const paidSet = new Set(paidIds);
  const contributors = people.filter(
    (p) => p.id !== honoreeId && (p.rsvp !== "not_going" || paidSet.has(p.id)),
  );
  const paid = contributors.filter((p) => paidSet.has(p.id));
  const pending = contributors.filter((p) => !paidSet.has(p.id));
  const per = perPersonCents ?? 0;
  const goalCents = perPersonCents ? per * contributors.length : null;
  return {
    contributors,
    paid,
    pending,
    collectedCents: per * paid.length,
    goalCents,
    progress: contributors.length ? Math.round((paid.length / contributors.length) * 100) : 0,
  };
}

/** Lo que toca a cada uno para llegar a un total, redondeado hacia arriba al euro. */
export function splitGoal(totalCents: number, people: number): number | null {
  if (!Number.isFinite(totalCents) || totalCents <= 0 || people <= 0) return null;
  return Math.ceil(totalCents / people / 100) * 100;
}
