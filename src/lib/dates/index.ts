import { TZDate } from "@date-fns/tz";
import { addDays, differenceInCalendarDays, format, isValid, nextSaturday, parse } from "date-fns";
import { es } from "date-fns/locale";

/** Toda la app muestra y calcula fechas en hora de Madrid. */
export const APP_TIME_ZONE = "Europe/Madrid";

export function inMadrid(date: Date | string | number): TZDate {
  return new TZDate(new Date(date).getTime(), APP_TIME_ZONE);
}

/** "2026-12-13" en Madrid. */
export function madridDateKey(date: Date | string | number): string {
  return format(inMadrid(date), "yyyy-MM-dd");
}

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase("es-ES") + s.slice(1);

/**
 * Fecha de un plan en formato humano (PLAN.md §6.2):
 * "Hoy · 21:00", "Mañana · 14:00", "Sábado 13 dic · 14:00", "Sáb 13 dic 2027".
 */
export function formatPlanDate(
  startsAt: string | null,
  options: { allDay?: boolean; now?: Date; short?: boolean } = {},
): string {
  if (!startsAt) return "Fecha por decidir";
  const { allDay = false, now = new Date(), short = false } = options;
  const date = inMadrid(startsAt);
  const today = inMadrid(now);
  const diff = differenceInCalendarDays(date, today);

  let day: string;
  if (diff === 0) day = "Hoy";
  else if (diff === 1) day = "Mañana";
  else if (diff === -1) day = "Ayer";
  else {
    const sameYear = date.getFullYear() === today.getFullYear();
    const pattern = short ? "EEE d MMM" : "EEEE d MMM";
    day = capitalize(format(date, sameYear ? pattern : `${pattern} yyyy`, { locale: es })).replace(
      /\.(?= |$)/g,
      "",
    );
  }
  return allDay ? day : `${day} · ${format(date, "HH:mm")}`;
}

export type WhenShortcut = "today" | "tomorrow" | "weekend" | "date";

export type WhenInput = {
  shortcut: WhenShortcut;
  /** "yyyy-MM-dd", solo con shortcut "date". */
  date?: string | null;
  /** "HH:mm"; sin hora → todo el día. */
  time?: string | null;
};

export type ResolvedWhen = { startsAt: string; allDay: boolean };

/** Día (en Madrid) al que apunta un atajo. "Este finde" = el sábado (hoy si ya es sábado o domingo). */
export function shortcutDay(
  shortcut: Exclude<WhenShortcut, "date">,
  now: Date = new Date(),
): string {
  const today = inMadrid(now);
  if (shortcut === "today") return format(today, "yyyy-MM-dd");
  if (shortcut === "tomorrow") return format(addDays(today, 1), "yyyy-MM-dd");
  const dow = today.getDay(); // 0 domingo, 6 sábado
  const saturday = dow === 6 || dow === 0 ? today : nextSaturday(today);
  return format(saturday, "yyyy-MM-dd");
}

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Convierte "cuándo" a un instante UTC (ISO) interpretado en Madrid. Devuelve null si no es válido. */
export function resolveWhen(input: WhenInput, now: Date = new Date()): ResolvedWhen | null {
  const day = input.shortcut === "date" ? input.date : shortcutDay(input.shortcut, now);
  if (!day) return null;
  const parsedDay = parse(day, "yyyy-MM-dd", new Date());
  if (!isValid(parsedDay)) return null;

  const time = input.time?.trim() || null;
  if (time && !TIME_RE.test(time)) return null;
  const [h, m] = time ? time.split(":").map(Number) : [0, 0];

  const local = new TZDate(
    parsedDay.getFullYear(),
    parsedDay.getMonth(),
    parsedDay.getDate(),
    h,
    m,
    0,
    APP_TIME_ZONE,
  );
  return { startsAt: new Date(local.getTime()).toISOString(), allDay: !time };
}

/** "Cambiado hace 2 h" durante las primeras 72 h tras el cambio; después, nada. */
export function recentChangeLabel(changedAt: string | null, now: Date = new Date()): string | null {
  if (!changedAt) return null;
  const minutes = Math.floor((now.getTime() - new Date(changedAt).getTime()) / 60000);
  if (minutes < 0 || minutes > 72 * 60) return null;
  if (minutes < 1) return "Cambiado ahora mismo";
  if (minutes < 60) return `Cambiado hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Cambiado hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `Cambiado hace ${days} ${days === 1 ? "día" : "días"}`;
}
