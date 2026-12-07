import { formatPlanDate } from "@/lib/dates";
import { mapLinks, type PlaceLike } from "@/lib/maps";

/**
 * "Copiar resumen del plan" (PLAN.md §6.3): fecha, lugar oficial con
 * enlace de mapa e info clave, listo para pegar en cualquier sitio.
 */
export function planSummaryText(input: {
  title: string;
  emoji?: string | null;
  startsAt: string | null;
  allDay: boolean;
  place?: (PlaceLike & { notes?: string | null }) | null;
  keyInfo?: readonly { label: string; value: string }[];
  url?: string | null;
  now?: Date;
}): string {
  const lines: string[] = [];
  lines.push(`${input.emoji ? `${input.emoji} ` : ""}${input.title}`);
  lines.push(`📅 ${formatPlanDate(input.startsAt, { allDay: input.allDay, now: input.now })}`);
  if (input.place) {
    const where = [input.place.name, input.place.address].filter(Boolean).join(" · ");
    lines.push(`📍 ${where}`);
    if (input.place.notes) lines.push(`   ${input.place.notes}`);
    lines.push(`   ${mapLinks(input.place).google}`);
  }
  for (const info of input.keyInfo ?? []) lines.push(`📌 ${info.label}: ${info.value}`);
  if (input.url) lines.push("", input.url);
  return lines.join("\n");
}
