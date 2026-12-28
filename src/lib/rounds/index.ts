/** Turnos de ronda (H22): a quién le toca pagar. */

export type RoundPerson = { id: string; name: string };

export function roundCounts(rounds: readonly { paidBy: string }[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const r of rounds) counts.set(r.paidBy, (counts.get(r.paidBy) ?? 0) + 1);
  return counts;
}

/**
 * Le toca a quien menos rondas ha pagado; si empatan, a quien hace más que no paga
 * (o nunca), y si no, por orden de la lista.
 */
export function nextRound<T extends RoundPerson>(
  people: readonly T[],
  rounds: readonly { paidBy: string; createdAt: string }[],
): T | null {
  if (!people.length) return null;
  const counts = roundCounts(rounds);
  const last = new Map<string, number>();
  rounds.forEach((r, i) => last.set(r.paidBy, i));
  return [...people]
    .map((p, order) => ({ p, order, n: counts.get(p.id) ?? 0, last: last.get(p.id) ?? -1 }))
    .sort((a, b) => a.n - b.n || a.last - b.last || a.order - b.order)[0].p;
}
