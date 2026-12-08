/**
 * Calendario mensual de planes (lógica pura). Semanas de lunes a domingo y
 * días como claves "yyyy-MM-dd" en hora de Madrid.
 */
import { TZDate } from "@date-fns/tz";
import { addDays, addMonths, endOfMonth, format, isValid, parse, startOfMonth } from "date-fns";
import { es } from "date-fns/locale";

import { APP_TIME_ZONE, madridDateKey } from "@/lib/dates";

export const WEEKDAY_LABELS = ["L", "M", "X", "J", "V", "S", "D"] as const;

export type CalendarDay = {
  key: string;
  day: number;
  inMonth: boolean;
  isToday: boolean;
};

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12" del parámetro, o el mes actual (Madrid) si no vale. */
export function parseMonth(value: unknown, now: Date = new Date()): string {
  if (typeof value === "string" && MONTH_RE.test(value)) return value;
  return madridDateKey(now).slice(0, 7);
}

/** Un día válido "yyyy-MM-dd", o null. */
export function parseDay(value: unknown): string | null {
  if (typeof value !== "string" || !DAY_RE.test(value)) return null;
  const d = parse(value, "yyyy-MM-dd", new Date());
  return isValid(d) && format(d, "yyyy-MM-dd") === value ? value : null;
}

function monthDate(month: string): Date {
  return parse(`${month}-01`, "yyyy-MM-dd", new Date());
}

export function shiftMonth(month: string, delta: number): string {
  return format(addMonths(monthDate(month), delta), "yyyy-MM");
}

/** "Diciembre 2026". */
export function monthLabel(month: string): string {
  const s = format(monthDate(month), "LLLL yyyy", { locale: es });
  return s.charAt(0).toLocaleUpperCase("es-ES") + s.slice(1);
}

/** "Martes 15 de diciembre". */
export function dayLabel(day: string): string {
  const s = format(parse(day, "yyyy-MM-dd", new Date()), "EEEE d 'de' MMMM", { locale: es });
  return s.charAt(0).toLocaleUpperCase("es-ES") + s.slice(1);
}

/** Semanas completas (lunes a domingo) que cubren el mes. */
export function monthGrid(month: string, now: Date = new Date()): CalendarDay[][] {
  const first = monthDate(month);
  const today = madridDateKey(now);
  const lead = (first.getDay() + 6) % 7; // lunes = 0
  const last = endOfMonth(first);
  const total = Math.ceil((lead + last.getDate()) / 7) * 7;
  const start = addDays(first, -lead);
  const weeks: CalendarDay[][] = [];
  for (let i = 0; i < total; i++) {
    const d = addDays(start, i);
    const key = format(d, "yyyy-MM-dd");
    if (i % 7 === 0) weeks.push([]);
    weeks[weeks.length - 1].push({
      key,
      day: d.getDate(),
      inMonth: d.getMonth() === first.getMonth(),
      isToday: key === today,
    });
  }
  return weeks;
}

/** Rango [desde, hasta) en UTC del mes en Madrid, para la consulta. */
export function monthRange(month: string): { from: string; to: string } {
  const first = monthDate(month);
  const next = startOfMonth(addMonths(first, 1));
  const tz = (d: Date) =>
    new Date(
      new TZDate(d.getFullYear(), d.getMonth(), d.getDate(), APP_TIME_ZONE).getTime(),
    ).toISOString();
  return { from: tz(first), to: tz(next) };
}

/** Agrupa planes por día (Madrid). Los que no tienen fecha se quedan fuera. */
export function groupByDay<T extends { startsAt: string | null }>(plans: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const p of plans) {
    if (!p.startsAt) continue;
    const key = madridDateKey(p.startsAt);
    const list = map.get(key) ?? [];
    list.push(p);
    map.set(key, list);
  }
  for (const list of map.values()) list.sort((a, b) => a.startsAt!.localeCompare(b.startsAt!));
  return map;
}

/**
 * Día que se abre al entrar: el pedido si es del mes; si no, hoy si cae en el
 * mes; si no, el primer día con planes; si no, el día 1.
 */
export function defaultDay(
  month: string,
  requested: string | null,
  daysWithPlans: Iterable<string>,
  now: Date = new Date(),
): string {
  if (requested && requested.startsWith(`${month}-`)) return requested;
  const today = madridDateKey(now);
  if (today.startsWith(`${month}-`)) return today;
  const first = [...daysWithPlans].filter((d) => d.startsWith(`${month}-`)).sort()[0];
  return first ?? `${month}-01`;
}
