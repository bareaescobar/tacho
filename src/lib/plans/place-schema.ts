import { z } from "zod";

import { parseMapsUrl } from "@/lib/maps";

export const PLACE_KINDS = ["venue", "meeting_point", "stop", "accommodation"] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export const PLACE_KIND_LABEL: Record<PlaceKind, string> = {
  venue: "Sitio del plan",
  meeting_point: "Punto de encuentro",
  stop: "Parada",
  accommodation: "Alojamiento",
};

const optionalText = (max: number, message: string) =>
  z
    .string()
    .optional()
    .transform((v) => (v ?? "").trim().replace(/\s+/g, " "))
    .pipe(z.string().max(max, message))
    .transform((v) => v || null);

const optionalNumber = z
  .string()
  .optional()
  .transform((v) => (v && v.trim() !== "" && Number.isFinite(Number(v)) ? Number(v) : null));

export const placeFormSchema = z
  .object({
    name: z
      .string()
      .transform((v) => v.trim().replace(/\s+/g, " "))
      .pipe(z.string().min(1, "Escribe el nombre del sitio.").max(120, "Máximo 120 caracteres.")),
    address: optionalText(300, "Dirección demasiado larga."),
    mapsUrl: z
      .string()
      .optional()
      .transform((v, ctx) => {
        const t = (v ?? "").trim();
        if (!t) return null;
        const parsed = parseMapsUrl(t);
        if (!parsed || t.length > 1000) {
          ctx.addIssue({ code: "custom", message: "Ese enlace no parece válido." });
          return z.NEVER;
        }
        return parsed.url;
      }),
    lat: optionalNumber,
    lng: optionalNumber,
    kind: z.enum(PLACE_KINDS).default("venue"),
    notes: optionalText(300, "Notas demasiado largas."),
    makeOfficial: z.boolean().default(false),
  })
  .transform((v) => {
    const valid =
      v.lat !== null && v.lng !== null && Math.abs(v.lat) <= 90 && Math.abs(v.lng) <= 180;
    return { ...v, lat: valid ? v.lat : null, lng: valid ? v.lng : null };
  });

export type PlaceFormValues = z.output<typeof placeFormSchema>;

export const keyInfoFormSchema = z.object({
  label: z
    .string()
    .transform((v) => v.trim().replace(/\s+/g, " "))
    .pipe(z.string().min(1, "Escribe una etiqueta.").max(40, "Máximo 40 caracteres.")),
  value: z
    .string()
    .transform((v) => v.trim())
    .pipe(z.string().min(1, "Escribe el dato.").max(200, "Máximo 200 caracteres.")),
  icon: z.string().optional(),
});
