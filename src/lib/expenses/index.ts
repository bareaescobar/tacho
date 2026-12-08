import { z } from "zod";

/**
 * Gastos del plan (PLAN.md §6.9). Todo en céntimos (enteros).
 * Redondeo determinista: los céntimos sobrantes van, de uno en uno, a los
 * participantes ordenados por id (o por mayor resto, en partes).
 */

export type SplitMode = "equal" | "shares" | "amounts";
export type Split = { participantId: string; amountCents: number };

const byId = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Reparto a partes iguales. */
export function splitEqual(totalCents: number, participantIds: string[]): Split[] {
  const ids = [...new Set(participantIds)].sort(byId);
  if (!ids.length || totalCents <= 0) return [];
  const base = Math.floor(totalCents / ids.length);
  let rest = totalCents - base * ids.length;
  return ids.map((participantId) => {
    const extra = rest > 0 ? 1 : 0;
    rest -= extra;
    return { participantId, amountCents: base + extra };
  });
}

/** Reparto por partes ("Ana 2, Luis 1"): método del mayor resto. */
export function splitByShares(
  totalCents: number,
  shares: { participantId: string; shares: number }[],
): Split[] {
  const list = shares
    .filter((s) => s.shares > 0)
    .sort((a, b) => byId(a.participantId, b.participantId));
  const sum = list.reduce((acc, s) => acc + s.shares, 0);
  if (!list.length || totalCents <= 0 || sum <= 0) return [];
  const raw = list.map((s) => {
    const exact = (totalCents * s.shares) / sum;
    return {
      participantId: s.participantId,
      floor: Math.floor(exact),
      rem: exact - Math.floor(exact),
    };
  });
  let rest = totalCents - raw.reduce((acc, r) => acc + r.floor, 0);
  const order = [...raw].sort((a, b) => b.rem - a.rem || byId(a.participantId, b.participantId));
  const extra = new Set<string>();
  for (const r of order) {
    if (rest <= 0) break;
    extra.add(r.participantId);
    rest--;
  }
  return raw.map((r) => ({
    participantId: r.participantId,
    amountCents: r.floor + (extra.has(r.participantId) ? 1 : 0),
  }));
}

/** Importes a mano: tienen que sumar el total exacto. */
export function splitByAmounts(totalCents: number, amounts: Split[]): Split[] | null {
  const list = amounts.filter((a) => a.amountCents > 0);
  const sum = list.reduce((acc, a) => acc + a.amountCents, 0);
  return list.length && sum === totalCents ? list : null;
}

export type ExpenseLike = { paidBy: string; amountCents: number; splits: Split[] };
export type SettlementLike = { from: string; to: string; amountCents: number };

/** Saldo de cada uno: positivo = le deben; negativo = debe. */
export function balances(
  expenses: ExpenseLike[],
  settlements: SettlementLike[] = [],
): Map<string, number> {
  const net = new Map<string, number>();
  const add = (id: string, v: number) => net.set(id, (net.get(id) ?? 0) + v);
  for (const e of expenses) {
    add(e.paidBy, e.amountCents);
    for (const s of e.splits) add(s.participantId, -s.amountCents);
  }
  for (const s of settlements) {
    // Quien paga reduce su deuda; quien cobra, lo que le deben.
    add(s.from, s.amountCents);
    add(s.to, -s.amountCents);
  }
  return net;
}

export type Transfer = { from: string; to: string; amountCents: number };

/**
 * Quién paga a quién con el mínimo de transferencias (voraz: el que más debe
 * paga al que más le deben). Resultado determinista.
 */
export function minTransfers(net: Map<string, number>): Transfer[] {
  const debtors = [...net].filter(([, v]) => v < 0).map(([id, v]) => ({ id, v: -v }));
  const creditors = [...net].filter(([, v]) => v > 0).map(([id, v]) => ({ id, v }));
  const sort = (l: { id: string; v: number }[]) => l.sort((a, b) => b.v - a.v || byId(a.id, b.id));
  const out: Transfer[] = [];
  sort(debtors);
  sort(creditors);
  while (debtors.length && creditors.length) {
    const d = debtors[0];
    const c = creditors[0];
    const amount = Math.min(d.v, c.v);
    out.push({ from: d.id, to: c.id, amountCents: amount });
    d.v -= amount;
    c.v -= amount;
    if (d.v === 0) debtors.shift();
    if (c.v === 0) creditors.shift();
    sort(debtors);
    sort(creditors);
  }
  return out;
}

/** "12,50" · "12.5" · "12 €" → 1250. null si no es un importe válido. */
export function parseEuros(input: string): number | null {
  const clean = input.replace(/€/g, "").replace(/\s/g, "");
  if (!/^\d{1,6}([.,]\d{1,2})?$/.test(clean)) return null;
  const [int, dec = ""] = clean.replace(",", ".").split(".");
  return Number(int) * 100 + Number(dec.padEnd(2, "0"));
}

/** 1250 → "12,50 €". */
export function formatEuros(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100).toLocaleString("es-ES");
  return `${sign}${euros},${String(abs % 100).padStart(2, "0")} €`;
}

export const expenseSchema = z.object({
  description: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(1, "Escribe qué es el gasto.").max(80, "Máximo 80 caracteres.")),
  amount: z.string().transform((v, ctx) => {
    const cents = parseEuros(v);
    if (cents === null || cents <= 0) {
      ctx.addIssue({ code: "custom", message: "Escribe un importe válido (por ejemplo, 12,50)." });
      return z.NEVER;
    }
    return cents;
  }),
  paidBy: z.string().uuid("Elige quién pagó."),
  mode: z.enum(["equal", "shares", "amounts"]),
  /** equal: ids; shares: {id: partes}; amounts: {id: "12,50"} */
  among: z.array(z.string().uuid()).default([]),
  shares: z.record(z.string(), z.number().int().min(0).max(99)).default({}),
  amounts: z.record(z.string(), z.string()).default({}),
});
export type ExpenseInput = z.input<typeof expenseSchema>;

/** Valida el formulario y calcula el reparto. */
export function buildExpense(
  input: ExpenseInput,
):
  | {
      ok: true;
      description: string;
      amountCents: number;
      paidBy: string;
      mode: SplitMode;
      splits: Split[];
    }
  | { ok: false; message: string } {
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { description, amount, paidBy, mode, among, shares, amounts } = parsed.data;
  let splits: Split[] | null = null;
  if (mode === "equal") splits = splitEqual(amount, among);
  if (mode === "shares") {
    splits = splitByShares(
      amount,
      Object.entries(shares).map(([participantId, s]) => ({ participantId, shares: s })),
    );
  }
  if (mode === "amounts") {
    const list: Split[] = [];
    for (const [participantId, v] of Object.entries(amounts)) {
      if (!v.trim()) continue;
      const cents = parseEuros(v);
      if (cents === null) return { ok: false, message: "Algún importe no es válido." };
      list.push({ participantId, amountCents: cents });
    }
    splits = splitByAmounts(amount, list);
    if (!splits) {
      return { ok: false, message: `Los importes tienen que sumar ${formatEuros(amount)}.` };
    }
  }
  if (!splits?.length) return { ok: false, message: "Elige entre quién se divide." };
  return { ok: true, description, amountCents: amount, paidBy, mode, splits };
}
