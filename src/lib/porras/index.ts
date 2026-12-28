/** Porras (H22): ¿quién acierta? */

export type Guess = { participantId: string; guess: string };

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/[–—:]/g, "-");

/** Número suelto («3», «2,5», «21:30» → minutos). Marcadores como «2-1» no cuentan. */
function asNumber(s: string): number | null {
  const t = s.trim();
  const time = /^(\d{1,2})[:.h](\d{2})$/.exec(t);
  if (time) return Number(time[1]) * 60 + Number(time[2]);
  if (/^-?\d+([.,]\d+)?$/.test(t)) return Number(t.replace(",", "."));
  return null;
}

/**
 * Ganadores: si el resultado y las apuestas son números (u horas), el más cercano
 * (empates incluidos); si no, quien lo clava (sin tildes ni mayúsculas).
 */
export function porraWinners(guesses: readonly Guess[], result: string): string[] {
  const r = asNumber(result);
  if (r !== null) {
    const scored = guesses
      .map((g) => ({ id: g.participantId, n: asNumber(g.guess) }))
      .filter((g): g is { id: string; n: number } => g.n !== null)
      .map((g) => ({ id: g.id, d: Math.abs(g.n - r) }));
    if (!scored.length) return [];
    const best = Math.min(...scored.map((s) => s.d));
    return scored.filter((s) => s.d === best).map((s) => s.id);
  }
  const target = norm(result);
  return guesses.filter((g) => norm(g.guess) === target).map((g) => g.participantId);
}
