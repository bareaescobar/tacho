import { z } from "zod";

import { normalizePhone } from "./phone";

export const DISPLAY_NAME_MAX = 40;

export const displayNameSchema = z
  .string()
  .transform((value) => value.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(1, "Escribe tu nombre.")
      .max(DISPLAY_NAME_MAX, `Máximo ${DISPLAY_NAME_MAX} caracteres.`),
  );

export const phoneSchema = z
  .string()
  .optional()
  .transform((value, ctx) => {
    if (!value || value.trim() === "") return null;
    const phone = normalizePhone(value);
    if (!phone) {
      ctx.addIssue({ code: "custom", message: "Ese teléfono no parece válido." });
      return z.NEVER;
    }
    return phone;
  });

export const profileFormSchema = z.object({
  displayName: displayNameSchema,
  phone: phoneSchema,
});

export type ProfileFormInput = z.input<typeof profileFormSchema>;
export type ProfileFormValues = z.output<typeof profileFormSchema>;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Ese correo no parece válido."));

/** Un perfil está completo cuando tiene nombre y ha pasado por el onboarding. */
export function needsOnboarding(
  profile: { display_name: string; onboarded_at: string | null } | null,
): boolean {
  if (!profile) return true;
  return !profile.onboarded_at || profile.display_name.trim() === "";
}

/** Iniciales para el avatar por defecto ("Juan Carlos" → "JC"). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const letters = parts.length === 1 ? [parts[0][0]] : [parts[0][0], parts[parts.length - 1][0]];
  return letters.join("").toLocaleUpperCase("es-ES");
}
