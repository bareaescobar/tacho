import { z } from "zod";

import { normalizePhone } from "@/lib/profile/phone";

import { RSVP_NOTE_MAX_LENGTH as RSVP_NOTE_MAX } from "./rsvp-ui";
import { TEMPLATE_KEYS } from "./templates";

export const PLAN_TITLE_MAX = 80;
export { RSVP_NOTE_MAX };
export const MAX_GUESTS = 50;

const guestNameSchema = z
  .string()
  .transform((v) => v.trim().replace(/\s+/g, " "))
  .pipe(z.string().min(1).max(40, "Nombre demasiado largo."));

/** Invitado: nombre y, si viene de la agenda, teléfono (se normaliza a E.164 o se descarta). */
export const guestSchema = z.object({
  name: guestNameSchema,
  phone: z
    .string()
    .nullable()
    .optional()
    .transform((v) => (v ? normalizePhone(v) : null)),
});

/** Datos del formulario de crear plan (los dos modos generan lo mismo). */
export const createPlanSchema = z
  .object({
    templateKey: z.enum(TEMPLATE_KEYS).default("quick"),
    title: z
      .string()
      .transform((v) => v.trim().replace(/\s+/g, " "))
      .pipe(
        z
          .string()
          .min(1, "Ponle un título al plan.")
          .max(PLAN_TITLE_MAX, `Máximo ${PLAN_TITLE_MAX} caracteres.`),
      ),
    emoji: z.string().trim().max(16).optional(),
    when: z.enum(["today", "tomorrow", "weekend", "date", "undecided"]).default("undecided"),
    date: z.string().optional(),
    time: z.string().optional(),
    guests: z.array(guestSchema).max(MAX_GUESTS).default([]),
    memberIds: z.array(z.uuid()).max(MAX_GUESTS).default([]),
  })
  .superRefine((value, ctx) => {
    if (value.when === "date" && !value.date) {
      ctx.addIssue({ code: "custom", path: ["date"], message: "Elige una fecha." });
    }
  });

export type CreatePlanInput = z.input<typeof createPlanSchema>;
export type CreatePlanValues = z.output<typeof createPlanSchema>;

export const rsvpNoteSchema = z
  .string()
  .optional()
  .transform((v) => (v ?? "").trim())
  .pipe(z.string().max(RSVP_NOTE_MAX, `Máximo ${RSVP_NOTE_MAX} caracteres.`))
  .transform((v) => v || null);

/**
 * Respuesta desde un enlace de invitación (PLAN.md §6.5).
 * `who`: id del invitado elegido, "new" (soy nuevo) o vacío (enlace personal).
 */
export const inviteResponseSchema = z
  .object({
    token: z.string().regex(/^[A-Za-z0-9_-]{10,64}$/),
    rsvp: z.enum(["going", "partial", "maybe", "not_going"]),
    note: rsvpNoteSchema,
    who: z
      .string()
      .optional()
      .transform((v) => v || null)
      .pipe(z.union([z.literal("new"), z.uuid(), z.null()])),
    name: z
      .string()
      .optional()
      .transform((v) => (v ?? "").trim().replace(/\s+/g, " "))
      .pipe(z.string().max(40, "Nombre demasiado largo."))
      .transform((v) => v || null),
  })
  .refine((v) => v.who !== "new" || v.name, {
    message: "Dinos cómo te llamas.",
    path: ["name"],
  });

export { decodeGuest, encodeGuest, uniqueGuests, uniqueNames, type Guest } from "./names";
