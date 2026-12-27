/** Family points (H20, PLAN.md §6.16). Lógica pura, sin juicio: solo para negociar. */
import type { TemplateKey } from "@/lib/plans/templates";

export type FpEntry = {
  id: string;
  delta: number;
  reason: string;
  createdAt: string;
  planId: string | null;
};

/** Coste sugerido de cada tipo de plan (editable al apuntarlo). */
export const TEMPLATE_FP_COST: Record<TemplateKey, number> = {
  quick: 1,
  dinner: 2,
  bbq: 3,
  birthday: 2,
  trip: 5,
  sport: 1,
  party: 3,
  secret_santa: 1,
  custom: 2,
};

/** Tareas y ratos de cuidado típicos que suman. */
export const FP_EARN_PRESETS: readonly { reason: string; delta: number; emoji: string }[] = [
  { reason: "Me quedo con los niños", delta: 2, emoji: "🧸" },
  { reason: "Hago la compra", delta: 1, emoji: "🛒" },
  { reason: "Cocino", delta: 1, emoji: "🍳" },
  { reason: "Plancha y lavadoras", delta: 1, emoji: "🧺" },
  { reason: "Madrugón con los peques", delta: 2, emoji: "⏰" },
  { reason: "Visita a la familia", delta: 2, emoji: "👵" },
];

export function fpCost(templateKey: string | null | undefined): number {
  return TEMPLATE_FP_COST[(templateKey ?? "custom") as TemplateKey] ?? TEMPLATE_FP_COST.custom;
}

export function fpBalance(entries: readonly Pick<FpEntry, "delta">[]): number {
  return entries.reduce((sum, e) => sum + e.delta, 0);
}

/** «Este plan: ~3 FP · tienes 5 🙂» */
export function fpHint(cost: number, balance: number): string {
  const face = balance >= cost ? "🙂" : balance > 0 ? "😬" : "🙈";
  return `Este plan: ~${cost} FP · tienes ${balance} ${face}`;
}

/** Valida un apunte: entero de 1 a 20, con motivo. */
export function parseFp(input: {
  amount: string;
  reason: string;
  kind: "earn" | "spend";
}): { ok: true; delta: number; reason: string } | { ok: false; message: string } {
  const n = Number(input.amount.trim());
  if (!Number.isInteger(n) || n < 1 || n > 20) {
    return { ok: false, message: "Pon un número de puntos entre 1 y 20." };
  }
  const reason = input.reason.trim().replace(/\s+/g, " ");
  if (!reason) return { ok: false, message: "Escribe el motivo." };
  if (reason.length > 120) return { ok: false, message: "El motivo es demasiado largo." };
  return { ok: true, delta: input.kind === "earn" ? n : -n, reason };
}
