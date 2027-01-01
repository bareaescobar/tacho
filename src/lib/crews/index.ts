import { z } from "zod";
import { nameKey } from "@/lib/plans/names";

/** Cuadrillas (PLAN.md §6.13). */

export const CREW_EMOJIS = ["🎾", "⚽", "🍻", "👨‍👩‍👧", "🎉", "🏖️", "🚴", "🎲", "🍷", "💼"] as const;

export const crewSchema = z.object({
  name: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(1, "Ponle nombre a la cuadrilla.").max(40, "Máximo 40 caracteres.")),
  emoji: z
    .string()
    .optional()
    .transform((v) => (v ?? "").trim())
    .pipe(z.string().max(16)),
});
export type CrewInput = z.input<typeof crewSchema>;

/** Al elegir una cuadrilla en "Quién", se añaden sus miembros (sin duplicar). */
export function applyCrew(
  members: readonly string[],
  crewMemberIds: readonly string[],
  selfId?: string | null,
): string[] {
  return [...new Set([...members, ...crewMemberIds.filter((id) => id !== selfId)])];
}

/** Al quitar la cuadrilla, se quitan sus miembros (los añadidos a mano también si eran de ella). */
export function removeCrew(members: readonly string[], crewMemberIds: readonly string[]): string[] {
  const out = new Set(crewMemberIds);
  return members.filter((id) => !out.has(id));
}

/**
 * ¿Esta persona ya está invitada? Compara sin tildes ni mayúsculas con la gente
 * con cuenta ya elegida y con los invitados por nombre.
 */
export function alreadyInvited(
  name: string,
  invited: { memberNames: readonly string[]; guestNames: readonly string[] },
): boolean {
  const key = nameKey(name);
  if (!key) return false;
  return [...invited.memberNames, ...invited.guestNames].some((n) => nameKey(n) === key);
}
