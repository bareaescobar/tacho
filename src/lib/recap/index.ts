/**
 * Resumen del año (PLAN.md §9 H21): lógica pura. Cuenta solo los planes ya
 * pasados del año a los que fui (voy / voy un rato), sin los cancelados.
 */

export type RecapPerson = { key: string; name: string; isMe: boolean };

export type RecapPlan = {
  id: string;
  title: string;
  emoji: string | null;
  startsAt: string;
  status: string;
  place: string | null;
  crewId: string | null;
  organizedByMe: boolean;
  myRsvp: string;
  /** Los que fueron (voy / voy un rato), yo incluido. */
  attendees: RecapPerson[];
};

export type RecapDrop = { planId: string; personKey: string; name: string };

export type Ranked = { name: string; count: number };

export type YearRecap = {
  year: number;
  total: number;
  organized: number;
  months: number[];
  busiestMonth: { month: number; count: number } | null;
  topEmoji: Ranked | null;
  topPlace: Ranked | null;
  topPeople: Ranked[];
  peopleCount: number;
  first: { id: string; title: string; emoji: string | null; startsAt: string } | null;
  last: { id: string; title: string; emoji: string | null; startsAt: string } | null;
  photos: number;
  avgRating: number | null;
  myDrops: number;
};

export const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

const ATTENDED = new Set(["going", "partial"]);

/** Año (en Madrid) de una fecha. */
export function madridYear(iso: string): number {
  return Number(
    new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Europe/Madrid" }).format(
      new Date(iso),
    ),
  );
}

function madridMonth(iso: string): number {
  return (
    Number(
      new Intl.DateTimeFormat("en", { month: "numeric", timeZone: "Europe/Madrid" }).format(
        new Date(iso),
      ),
    ) - 1
  );
}

/** Planes que cuentan para el resumen de ese año. */
export function recapPlans(plans: readonly RecapPlan[], year: number, now: Date): RecapPlan[] {
  return plans
    .filter(
      (p) =>
        p.status !== "cancelled" &&
        ATTENDED.has(p.myRsvp) &&
        new Date(p.startsAt) <= now &&
        madridYear(p.startsAt) === year,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

function rank(names: string[]): Ranked[] {
  const counts = new Map<string, number>();
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
}

export function yearRecap(input: {
  plans: readonly RecapPlan[];
  year: number;
  now: Date;
  photos?: number;
  ratings?: readonly number[];
  myDrops?: number;
}): YearRecap {
  const plans = recapPlans(input.plans, input.year, input.now);
  const months = Array.from({ length: 12 }, () => 0);
  for (const p of plans) months[madridMonth(p.startsAt)]++;
  const max = Math.max(...months);
  const people = new Map<string, string>();
  const together: string[] = [];
  for (const p of plans) {
    for (const a of p.attendees) {
      if (a.isMe) continue;
      people.set(a.key, a.name);
      together.push(a.key);
    }
  }
  const topPeople = rank(together)
    .slice(0, 3)
    .map((r) => ({ name: people.get(r.name) ?? r.name, count: r.count }));
  const short = (p: RecapPlan | undefined) =>
    p ? { id: p.id, title: p.title, emoji: p.emoji, startsAt: p.startsAt } : null;
  const ratings = input.ratings ?? [];
  return {
    year: input.year,
    total: plans.length,
    organized: plans.filter((p) => p.organizedByMe).length,
    months,
    busiestMonth: max > 0 ? { month: months.indexOf(max), count: max } : null,
    topEmoji: rank(plans.flatMap((p) => (p.emoji ? [p.emoji] : [])))[0] ?? null,
    topPlace: rank(plans.flatMap((p) => (p.place ? [p.place] : [])))[0] ?? null,
    topPeople,
    peopleCount: people.size,
    first: short(plans[0]),
    last: short(plans.at(-1)),
    photos: input.photos ?? 0,
    avgRating: ratings.length
      ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
      : null,
    myDrops: input.myDrops ?? 0,
  };
}

export type CrewRecap = {
  crewId: string;
  total: number;
  topPlace: Ranked | null;
  /** El que más veces fue. */
  neverMisses: Ranked | null;
  /** «Premio Plantón»: solo si la cuadrilla lo tiene activado. */
  planton: Ranked | null;
};

/** Resumen de una cuadrilla: sus planes del año (los míos con ella). */
export function crewRecap(input: {
  crewId: string;
  plans: readonly RecapPlan[];
  drops: readonly RecapDrop[];
  year: number;
  now: Date;
  plantonEnabled: boolean;
}): CrewRecap {
  const plans = input.plans.filter(
    (p) =>
      p.crewId === input.crewId &&
      p.status !== "cancelled" &&
      new Date(p.startsAt) <= input.now &&
      madridYear(p.startsAt) === input.year,
  );
  const ids = new Set(plans.map((p) => p.id));
  const names = new Map<string, string>();
  const going: string[] = [];
  for (const p of plans)
    for (const a of p.attendees) {
      names.set(a.key, a.name);
      going.push(a.key);
    }
  const top = rank(going)[0];
  const drops = input.drops.filter((d) => ids.has(d.planId));
  for (const d of drops) names.set(d.personKey, d.name);
  const planton = rank(drops.map((d) => d.personKey))[0];
  return {
    crewId: input.crewId,
    total: plans.length,
    topPlace: rank(plans.flatMap((p) => (p.place ? [p.place] : [])))[0] ?? null,
    neverMisses: top ? { name: names.get(top.name) ?? top.name, count: top.count } : null,
    planton:
      input.plantonEnabled && planton
        ? { name: names.get(planton.name) ?? planton.name, count: planton.count }
        : null,
  };
}

/** Qué año enseñar: en enero, el que acaba de terminar. */
export function defaultRecapYear(now: Date): number {
  const year = madridYear(now.toISOString());
  return madridMonth(now.toISOString()) === 0 ? year - 1 : year;
}

/** La tarjeta en Inicio solo en diciembre y enero. */
export function recapSeason(now: Date): boolean {
  const m = madridMonth(now.toISOString());
  return m === 11 || m === 0;
}
