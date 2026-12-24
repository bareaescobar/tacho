import { format } from "date-fns";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";

import { PlanStatusBadge } from "@/components/plan/PlanStatusBadge";
import { Button } from "@/components/ui/button";
import {
  WEEKDAY_LABELS,
  dayLabel,
  defaultDay,
  groupByDay,
  monthGrid,
  monthLabel,
  monthRange,
  parseDay,
  parseMonth,
  shiftMonth,
} from "@/lib/calendar";
import { inMadrid, madridDateKey } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { getCalendarPlans, type CalendarPlan } from "@/server/calendar";
import { sayLine } from "@/server/voice";

const href = (month: string, day?: string) =>
  `/?vista=calendario&mes=${month}${day ? `&dia=${day}` : ""}`;

function planTime(p: CalendarPlan): string {
  if (!p.startsAt) return "Sin fecha";
  return p.allDay ? "Todo el día" : format(inMadrid(p.startsAt), "HH:mm");
}

/** Color de la chapita según mi respuesta (todo con tokens del tema). */
function chipTone(p: CalendarPlan): string {
  if (p.status === "cancelled" || p.myRsvp === "not_going") return "bg-muted text-muted-foreground";
  if (p.myRsvp === "going" || p.myRsvp === "partial") return "bg-going/20 text-foreground";
  if (p.myRsvp === "maybe") return "bg-maybe/25 text-foreground";
  return "bg-azulejo/15 text-foreground ring-1 ring-azulejo/40 ring-inset";
}

function PlanRow({ plan }: { plan: CalendarPlan }) {
  return (
    <li>
      <Link
        href={`/plan/${plan.id}`}
        className={cn(
          "flex min-h-16 items-center gap-3 rounded-2xl border bg-card p-3 text-card-foreground transition-colors hover:bg-secondary/60",
          plan.status === "cancelled" && "opacity-70",
        )}
      >
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-2xl"
        >
          {plan.emoji ?? "✨"}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span
            className={cn("truncate font-semibold", plan.status === "cancelled" && "line-through")}
          >
            {plan.title}
          </span>
          <span className="flex items-center gap-2 text-sm text-muted-foreground">
            {planTime(plan)}
            <PlanStatusBadge status={plan.status} />
          </span>
        </span>
        <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  );
}

/** Planes en vista Calendario: el mes con puntos y, debajo, los planes del día. */
export async function CalendarView({ mes, dia }: { mes: unknown; dia: unknown }) {
  const now = new Date();
  const month = parseMonth(mes, now);
  const [{ dated, undated }, emptyDay] = await Promise.all([
    getCalendarPlans(monthRange(month)),
    sayLine("calendarEmptyDay"),
  ]);
  const byDay = groupByDay(dated);
  const selected = defaultDay(month, parseDay(dia), byDay.keys(), now);
  const weeks = monthGrid(month, now);
  const today = madridDateKey(now);
  const dayPlans = byDay.get(selected) ?? [];
  const canCreate = selected >= today;
  const monthLive = dated.filter((p) => p.status !== "cancelled");

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_20rem]">
        <section
          aria-labelledby="mes"
          className="flex flex-col gap-3 rounded-3xl border bg-card p-3 text-card-foreground md:p-5"
        >
          <div className="flex items-center justify-between gap-2">
            <Button asChild variant="ghost" size="icon" className="size-11 rounded-full">
              <Link href={href(shiftMonth(month, -1))} aria-label="Mes anterior" scroll={false}>
                <ChevronLeft className="size-6" aria-hidden />
              </Link>
            </Button>
            <div className="flex flex-col items-center">
              <h2 id="mes" className="text-lg font-bold" aria-live="polite">
                {monthLabel(month)}
              </h2>
              <p className="text-xs text-muted-foreground">
                {monthLive.length === 0
                  ? "Mes libre"
                  : `${monthLive.length === 1 ? "1 plan" : `${monthLive.length} planes`} ${monthLive
                      .slice(0, 6)
                      .map((p) => p.emoji ?? "✨")
                      .join(" ")}`}
              </p>
            </div>
            <Button asChild variant="ghost" size="icon" className="size-11 rounded-full">
              <Link href={href(shiftMonth(month, 1))} aria-label="Mes siguiente" scroll={false}>
                <ChevronRight className="size-6" aria-hidden />
              </Link>
            </Button>
          </div>

          <div role="grid" aria-labelledby="mes" className="flex flex-col gap-1">
            <div role="row" className="grid grid-cols-7 gap-1">
              {WEEKDAY_LABELS.map((d) => (
                <span
                  key={d}
                  role="columnheader"
                  className="text-center text-xs font-semibold text-muted-foreground"
                >
                  {d}
                </span>
              ))}
            </div>
            {weeks.map((week) => (
              <div key={week[0].key} role="row" className="grid grid-cols-7 gap-1">
                {week.map((d) => {
                  const plans = byDay.get(d.key) ?? [];
                  const isSelected = d.key === selected;
                  const live = plans.filter((p) => p.status !== "cancelled");
                  const past = d.key < today;
                  return (
                    <span key={d.key} role="gridcell" aria-selected={isSelected}>
                      <Link
                        href={href(d.key.slice(0, 7), d.key)}
                        scroll={false}
                        aria-label={`${dayLabel(d.key)}${plans.length ? `, ${plans.length === 1 ? "1 plan" : `${plans.length} planes`}` : ""}`}
                        aria-current={d.isToday ? "date" : undefined}
                        data-day={d.key}
                        className={cn(
                          "group relative flex aspect-square min-h-11 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-xl p-0.5 text-sm md:justify-start font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md active:scale-95 md:aspect-auto md:min-h-24 md:items-stretch md:p-1.5",
                          d.inMonth ? "text-foreground" : "text-muted-foreground/50",
                          past && d.inMonth && !isSelected && "opacity-60",
                          isSelected
                            ? "bg-primary text-primary-foreground shadow-md"
                            : live.length
                              ? "bg-secondary hover:bg-secondary/70"
                              : "hover:bg-secondary/60",
                        )}
                      >
                        <span
                          className={cn(
                            "flex size-5 shrink-0 items-center justify-center rounded-full text-xs md:size-6 md:self-start",
                            d.isToday &&
                              (isSelected
                                ? "bg-primary-foreground text-primary"
                                : "bg-primary text-primary-foreground"),
                          )}
                        >
                          {d.day}
                        </span>
                        {/* Móvil: emojis de los planes del día. */}
                        {plans.length ? (
                          <span
                            className="flex items-center text-sm leading-none md:hidden"
                            aria-hidden
                          >
                            <span
                              className={cn(
                                "transition-transform group-hover:scale-125",
                                !live.length && "grayscale",
                              )}
                            >
                              {(live[0] ?? plans[0]).emoji ?? "✨"}
                            </span>
                            {plans.length > 1 ? (
                              <span
                                className={cn(
                                  "ml-px rounded-full px-0.5 text-[0.55rem] leading-tight font-bold",
                                  isSelected
                                    ? "bg-primary-foreground text-primary"
                                    : "bg-primary text-primary-foreground",
                                )}
                              >
                                +{plans.length - 1}
                              </span>
                            ) : null}
                          </span>
                        ) : null}
                        {/* Escritorio: chapitas con emoji, hora y título. */}
                        {plans.length ? (
                          <span className="hidden min-w-0 flex-col gap-1 md:flex" aria-hidden>
                            {plans.slice(0, 2).map((p) => (
                              <span
                                key={p.id}
                                className={cn(
                                  "flex min-w-0 items-center gap-1 rounded-md px-1 py-0.5 text-left text-xs font-medium",
                                  isSelected ? "bg-primary-foreground/20" : chipTone(p),
                                  p.status === "cancelled" && "line-through opacity-60",
                                )}
                              >
                                <span className="shrink-0">{p.emoji ?? "✨"}</span>
                                <span className="truncate">{p.title}</span>
                              </span>
                            ))}
                            {plans.length > 2 ? (
                              <span className="px-1 text-left text-xs font-semibold opacity-80">
                                +{plans.length - 2} más
                              </span>
                            ) : null}
                          </span>
                        ) : null}
                      </Link>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <ul
            className="hidden flex-wrap gap-3 pt-1 text-xs text-muted-foreground md:flex"
            aria-label="Leyenda"
          >
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-going/20" aria-hidden /> Voy
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-3 rounded bg-maybe/25" aria-hidden /> Quizá
            </li>
            <li className="flex items-center gap-1.5">
              <span
                className="size-3 rounded bg-azulejo/15 ring-1 ring-azulejo/40 ring-inset"
                aria-hidden
              />{" "}
              Sin responder
            </li>
          </ul>
        </section>

        <div className="flex flex-col gap-6">
          <section
            key={selected}
            aria-labelledby="dia"
            className="flex animate-in flex-col gap-3 duration-300 fade-in slide-in-from-bottom-2"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 id="dia" className="text-lg font-bold">
                {selected === today ? "Hoy" : dayLabel(selected)}
              </h2>
              {canCreate ? (
                <Button asChild size="sm">
                  <Link href={`/nuevo?fecha=${selected}`}>
                    <Plus aria-hidden />
                    Plan este día
                  </Link>
                </Button>
              ) : null}
            </div>
            {dayPlans.length ? (
              <ul className="flex flex-col gap-2">
                {dayPlans.map((p) => (
                  <PlanRow key={p.id} plan={p} />
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                {emptyDay}
              </p>
            )}
          </section>

          {undated.length ? (
            <section aria-labelledby="sin-fecha" className="flex flex-col gap-3">
              <h2 id="sin-fecha" className="text-lg font-bold">
                Sin fecha todavía
              </h2>
              <ul className="flex flex-col gap-2">
                {undated.map((p) => (
                  <PlanRow key={p.id} plan={p} />
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
