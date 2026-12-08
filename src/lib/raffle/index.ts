import { z } from "zod";

/**
 * Ruleta y equipos (PLAN.md §6.10). El sorteo lo hace el servidor
 * (`draw_raffle`); aquí está el mismo cálculo para comprobarlo con la semilla
 * guardada: candidatos ordenados por sha256("<semilla>:<id>").
 */

export const RAFFLE_PRESETS = [
  "¿Quién va a por la bebida?",
  "¿Quién conduce?",
  "¿Quién paga la ronda?",
  "¿Quién reserva?",
] as const;

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hash = await globalThis.crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Orden de los candidatos para una semilla (igual que `public.raffle_order`). */
export async function raffleOrder(seed: string, ids: readonly string[]): Promise<string[]> {
  const keyed = await Promise.all(
    [...new Set(ids)].map(async (id) => ({ id, key: await sha256Hex(`${seed}:${id}`) })),
  );
  return keyed
    .sort((a, b) =>
      a.key < b.key ? -1 : a.key > b.key ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
    )
    .map((k) => k.id);
}

/** Reparto en equipos: 1º al equipo 1, 2º al 2… */
export function dealTeams(order: readonly string[], teamCount: number): string[][] {
  const teams: string[][] = Array.from({ length: Math.max(0, teamCount) }, () => []);
  if (!teams.length) return [];
  order.forEach((id, i) => teams[i % teamCount].push(id));
  return teams;
}

export type RaffleRecord = {
  kind: "pick" | "teams";
  seed: string;
  candidateIds: string[];
  winnerId: string | null;
  teamCount: number | null;
  teams: string[][] | null;
};

/** ¿El resultado guardado sale de su semilla? */
export async function verifyRaffle(r: RaffleRecord): Promise<boolean> {
  const order = await raffleOrder(r.seed, r.candidateIds);
  if (r.kind === "pick") return order[0] === r.winnerId;
  if (!r.teamCount || !r.teams) return false;
  return JSON.stringify(dealTeams(order, r.teamCount)) === JSON.stringify(r.teams);
}

export const raffleSchema = z
  .object({
    title: z
      .string()
      .transform((v) => v.trim().replace(/\s+/g, " "))
      .pipe(z.string().min(1, "Escribe qué se sortea.").max(80, "Máximo 80 caracteres.")),
    kind: z.enum(["pick", "teams"]),
    candidates: z.array(z.string().uuid()).transform((l) => [...new Set(l)]),
    teamCount: z.number().int().min(2).max(6).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.candidates.length < 2) {
      ctx.addIssue({ code: "custom", message: "Hacen falta al menos 2 personas." });
    }
    if (v.kind === "teams" && (!v.teamCount || v.teamCount > v.candidates.length)) {
      ctx.addIssue({ code: "custom", message: "No hay gente para tantos equipos." });
    }
  });
export type RaffleInput = z.input<typeof raffleSchema>;
