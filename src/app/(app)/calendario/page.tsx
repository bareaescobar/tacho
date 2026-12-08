import { format } from "date-fns";
import { ChevronLeft, ChevronRight, List, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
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

export const metadata: Metadata = { title: "Calendario" };

const href = (month: string, day?: string) => `/calendario?mes=${month}${day ? `&dia=${day}` : ""}`;

function planTime(p: CalendarPlan): string {
  if (!p.startsAt) return "Sin fecha";
  return p.allDay ? "Todo el día" : format(inMadrid(p.startsAt), "HH:mm");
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

/** Calendario del mes con mis planes. Se llega desde Inicio. */
export default async function CalendarPage({ searchParams }: PageProps<"/calendario">) {
  const { mes, dia } = await searchParams;
  const now = new Date();
  const month = parseMonth(mes, now);
  const [{ dated, undated }, tip, emptyDay] = await Promise.all([
    getCalendarPlans(monthRange(month)),
    sayLine("tipCalendar"),
    sayLine("calendarEmptyDay"),
  ]);
  const byDay = groupByDay(dated);
  const selected = defaultDay(month, parseDay(dia), byDay.keys(), now);
  const weeks = monthGrid(month, now);
  const today = madridDateKey(now);
  const dayPlans = byDay.get(selected) ?? [];
  const canCreate = selected >= today;

  return (
    <>
      <PageHeader
        back={{ href: "/", label: "a Inicio" }}
        title="Calendario"
        tacho={tip}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/">
              <List aria-hidden />
              Lista
            </Link>
          </Button>
        }
      />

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
            <h2 id="mes" className="text-lg font-bold" aria-live="polite">
              {monthLabel(month)}
            </h2>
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
                  return (
                    <span key={d.key} role="gridcell" aria-selected={isSelected}>
                      <Link
                        href={href(d.key.slice(0, 7), d.key)}
                        scroll={false}
                        aria-label={`${dayLabel(d.key)}${plans.length ? `, ${plans.length === 1 ? "1 plan" : `${plans.length} planes`}` : ""}`}
                        aria-current={d.isToday ? "date" : undefined}
                        data-day={d.key}
                        className={cn(
                          "flex aspect-square min-h-11 flex-col items-center justify-center gap-1 rounded-xl text-sm font-semibold transition-colors",
                          d.inMonth ? "text-foreground" : "text-muted-foreground/60",
                          d.isToday && !isSelected && "ring-2 ring-primary ring-inset",
                          isSelected
                            ? "bg-primary text-primary-foreground"
                            : plans.length
                              ? "bg-secondary hover:bg-secondary/70"
                              : "hover:bg-secondary/60",
                        )}
                      >
                        {d.day}
                        <span className="flex h-1.5 gap-0.5" aria-hidden>
                          {plans.slice(0, 3).map((p) => (
                            <span
                              key={p.id}
                              className={cn(
                                "size-1.5 rounded-full",
                                isSelected
                                  ? "bg-primary-foreground"
                                  : live.includes(p)
                                    ? "bg-primary"
                                    : "bg-muted-foreground/50",
                              )}
                            />
                          ))}
                        </span>
                      </Link>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
        </section>

        <div className="flex flex-col gap-6">
          <section aria-labelledby="dia" className="flex flex-col gap-3">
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
