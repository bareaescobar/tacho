import { format } from "date-fns";
import { es } from "date-fns/locale";

import { formatPlanDate, inMadrid } from "@/lib/dates";
import { mapLinks, type PlaceLike } from "@/lib/maps";
import { phoneForWhatsApp } from "@/lib/profile/phone";

/**
 * Todos los mensajes que la app prepara para WhatsApp (PLAN.md §6.4).
 * Siempre los envía una persona con un toque: aquí solo se redactan.
 */

export const WHATSAPP_GROUP_URL = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/;

export type MessagePlan = {
  title: string;
  emoji?: string | null;
  startsAt: string | null;
  allDay: boolean;
  place?: PlaceLike | null;
  whatsappGroupUrl?: string | null;
};

export type WhatsAppMessageType =
  | "invite"
  | "placeChanged"
  | "timeChanged"
  | "reminder"
  | "dateFixed"
  | "pollOpen"
  | "expenses"
  | "raffle"
  | "missing"
  | "rides";

export type MessageOptions = {
  /** Enlace para responder (personal `/i/…` o general `/p/…`). */
  link?: string | null;
  /** Nombre de la persona, para saludarla en un mensaje personal. */
  name?: string | null;
  /** Para "pollOpen": la pregunta y las opciones ya en texto. */
  poll?: { question: string; options: readonly string[] } | null;
  /** Para "expenses": total y transferencias ya formateados. */
  expenses?: {
    total: string;
    transfers: readonly { from: string; to: string; amount: string }[];
  } | null;
  /** Para "raffle": lo sorteado y el resultado ya en texto. */
  raffle?: {
    title: string;
    winner?: string | null;
    teams?: readonly (readonly string[])[] | null;
  } | null;
  /** Para "missing": plazas libres y cupo ("3/4"). */
  missing?: { count: number; max: number; playing: number } | null;
  /** Para "rides": una línea por coche y quién se queda sin sitio. */
  rides?: { lines: readonly string[]; without: readonly string[] } | null;
  now?: Date;
};

function heading(plan: MessagePlan, prefix: string): string {
  return `${plan.emoji ?? "✨"} ${prefix}${plan.title}`;
}

function whenLine(plan: MessagePlan, now?: Date): string {
  return `📅 ${formatPlanDate(plan.startsAt, { allDay: plan.allDay, now })}`;
}

function placeLine(place: PlaceLike): string {
  const where = [place.name, place.address].filter(Boolean).join(", ");
  return `📍 ${where} → ${mapLinks(place).google}`;
}

export function buildWhatsAppMessage(
  type: WhatsAppMessageType,
  plan: MessagePlan,
  options: MessageOptions = {},
): string {
  const { link, name, now, poll, expenses, raffle, missing, rides } = options;
  const lines: string[] = [];
  const hello = name ? `¡Hola, ${name}! ` : "";

  switch (type) {
    case "invite":
      lines.push(heading(plan, `${hello}¡Plan! `), whenLine(plan, now));
      if (plan.place) lines.push(placeLine(plan.place));
      if (link) lines.push(`👉 ¿Te apuntas? Responde aquí: ${link}`);
      if (plan.whatsappGroupUrl) lines.push(`💬 Grupo: ${plan.whatsappGroupUrl}`);
      break;
    case "placeChanged":
      lines.push(heading(plan, "Cambio de sitio · "));
      lines.push(plan.place ? placeLine(plan.place) : "📍 Sitio por decidir");
      lines.push(whenLine(plan, now));
      if (link) lines.push(`👉 Toda la info: ${link}`);
      break;
    case "timeChanged":
      lines.push(heading(plan, "Cambio de hora · "), whenLine(plan, now));
      if (plan.place) lines.push(placeLine(plan.place));
      if (link) lines.push(`👉 Toda la info: ${link}`);
      break;
    case "dateFixed":
      lines.push(heading(plan, "Fecha fijada · "), whenLine(plan, now));
      if (plan.place) lines.push(placeLine(plan.place));
      if (link) lines.push(`👉 ¿Vas? Responde aquí: ${link}`);
      break;
    case "pollOpen":
      lines.push(heading(plan, "¡A votar! · "));
      if (poll) {
        lines.push(`🗳️ ${poll.question}`);
        for (const option of poll.options) lines.push(`• ${option}`);
      }
      if (link) lines.push(`👉 Vota aquí: ${link}`);
      break;
    case "expenses":
      lines.push(heading(plan, "Cuentas · "));
      if (expenses) {
        lines.push(`💶 Total: ${expenses.total}`);
        if (expenses.transfers.length) {
          lines.push("Para quedar en paz:");
          for (const t of expenses.transfers) lines.push(`• ${t.from} → ${t.to}: ${t.amount}`);
        } else {
          lines.push("✅ Todo saldado. ¡Así da gusto!");
        }
      }
      if (link) lines.push(`👉 Detalle: ${link}`);
      break;
    case "raffle":
      lines.push(heading(plan, "Ruleta · "));
      if (raffle) {
        lines.push(`🎲 ${raffle.title}`);
        if (raffle.winner) lines.push(`👉 Le ha tocado a ${raffle.winner}`);
        raffle.teams?.forEach((team, i) => lines.push(`Equipo ${i + 1}: ${team.join(", ")}`));
      }
      if (link) lines.push(`🔍 Sorteo verificable: ${link}`);
      break;
    case "missing": {
      const n = missing?.count ?? 1;
      lines.push(
        heading(plan, n === 1 ? "¡Falta uno! · " : `¡Faltan ${n}! · `),
        whenLine(plan, now),
      );
      if (plan.place) lines.push(placeLine(plan.place));
      if (missing) lines.push(`👥 Vamos ${missing.playing}/${missing.max}`);
      if (link) lines.push(`👉 ¿Te vienes? Apúntate aquí: ${link}`);
      break;
    }
    case "rides":
      lines.push(heading(plan, "Coches · "), whenLine(plan, now));
      if (rides) {
        lines.push(...rides.lines);
        if (rides.without.length) lines.push(`🙋 Sin coche: ${rides.without.join(", ")}`);
      }
      if (link) lines.push(`👉 Apúntate a un coche: ${link}`);
      break;
    case "reminder":
      lines.push(heading(plan, "Recordatorio · "), whenLine(plan, now));
      if (plan.place) lines.push(placeLine(plan.place));
      if (link) lines.push(`👉 ¿Vas? Responde aquí: ${link}`);
      break;
  }
  return lines.join("\n");
}

/** "Me apetece…" para el grupo de la cuadrilla (PLAN.md §6.15). */
export function cravingMessage(text: string, link: string): string {
  return `${text}\n¿Quién se apunta? 👉 ${link}`;
}

/** Invitación a una cuadrilla (PLAN.md §6.13). */
export function crewInviteMessage(
  crew: { name: string; emoji?: string | null },
  link: string,
): string {
  return `${crew.emoji ?? "👥"} ¡Únete a «${crew.name}» en Tacho! Así quedamos sin perdernos nada.\n👉 ${link}`;
}

/** Amigo invisible: que todos entren y escriban su lista de deseos (PLAN.md §6.11). */
export function secretSantaMessage(
  title: string,
  link: string,
  extra: { budget?: string | null; date?: string | null } = {},
): string {
  const lines = [`🎁 ¡Amigo invisible «${title}»!`];
  if (extra.budget) lines.push(`💶 Presupuesto: ${extra.budget}`);
  if (extra.date) lines.push(`📅 Entrega: ${extra.date}`);
  lines.push(`Entra, apúntate y escribe tu lista de deseos 👉 ${link}`);
  return lines.join("\n");
}

/** Bote del regalo (H19). Para un chat SIN la persona del cumple. */
export function giftPotMessage(r: {
  title: string;
  honoree?: string | null;
  gift?: string | null;
  perPerson?: string | null;
  collector?: string | null;
  link: string;
}): string {
  const lines = [`🤫 Bote para el regalo${r.honoree ? ` de ${r.honoree}` : ""} («${r.title}»)`];
  if (r.gift) lines.push(`🎁 Regalo: ${r.gift}`);
  if (r.perPerson) lines.push(`💶 Toca a ${r.perPerson} por cabeza`);
  if (r.collector) lines.push(`🙋 Lo recoge: ${r.collector}`);
  lines.push(`Marca que has puesto tu parte aquí 👉 ${r.link}`);
  lines.push("¡Que no se entere nadie! 🙊");
  return lines.join("\n");
}

/** Resumen del año para compartir (H21). */
export function yearRecapMessage(r: {
  year: number;
  total: number;
  topPlace?: string | null;
  topPerson?: string | null;
  topEmoji?: string | null;
}): string {
  const lines = [`🎉 Mi ${r.year} en Tacho: ${r.total === 1 ? "1 plan" : `${r.total} planes`}`];
  if (r.topEmoji) lines.push(`Lo que más: ${r.topEmoji}`);
  if (r.topPlace) lines.push(`📍 Sitio estrella: ${r.topPlace}`);
  if (r.topPerson) lines.push(`👯 Con quien más: ${r.topPerson}`);
  lines.push("¡A por más el año que viene! 🍻");
  return lines.join("\n");
}

/** `https://wa.me/?text=` (elegir chat) o `https://wa.me/<tel>?text=` (una persona). */
export function whatsappLink(text: string, phone?: string | null): string {
  const to = phone ? phoneForWhatsApp(phone) : "";
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

/** Nombre sugerido para el grupo: "🎾 Pádel sáb 13". */
export function suggestGroupName(plan: Pick<MessagePlan, "title" | "emoji" | "startsAt">): string {
  const title = plan.title.length > 40 ? `${plan.title.slice(0, 39).trimEnd()}…` : plan.title;
  const day = plan.startsAt
    ? ` ${format(inMadrid(plan.startsAt), "EEE d", { locale: es }).replace(".", "")}`
    : "";
  return `${plan.emoji ? `${plan.emoji} ` : ""}${title}${day}`;
}

export function isWhatsAppGroupUrl(value: string | null | undefined): boolean {
  return !!value && WHATSAPP_GROUP_URL.test(value.trim());
}

/** Se queda con el enlace de grupo aunque venga dentro de un texto pegado. */
export function extractWhatsAppGroupUrl(value: string | null | undefined): string | null {
  const match = value?.match(/https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+/);
  return match ? match[0] : null;
}
