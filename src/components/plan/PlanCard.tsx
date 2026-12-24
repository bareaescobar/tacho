import { CalendarDays, ChevronRight, Users } from "lucide-react";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { formatPlanDate } from "@/lib/dates";
import { attendanceSummary } from "@/lib/plans/status";
import { cn } from "@/lib/utils";
import type { PlanSummary } from "@/server/plans";

import { PlanStatusBadge } from "./PlanStatusBadge";

/** Tarjeta de plan para Inicio: emoji, título, fecha y asistencia. */
/** Cada plan con su color de fondo (tokens del tema), estable por id. */
const TILE_TONES = [
  "bg-linear-to-br from-primary/20 to-maybe/20",
  "bg-linear-to-br from-azulejo/20 to-going/15",
  "bg-linear-to-br from-going/20 to-maybe/20",
  "bg-linear-to-br from-maybe/25 to-primary/15",
];
function tileTone(id: string): string {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return TILE_TONES[h % TILE_TONES.length];
}

export function PlanCard({
  summary,
  highlight = false,
}: {
  summary: PlanSummary;
  highlight?: boolean;
}) {
  const { plan, myRsvp, participants } = summary;
  return (
    <Link
      href={`/plan/${plan.id}`}
      className={cn(
        "group flex items-center gap-4 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm transition-all duration-200 hover:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-md motion-safe:active:scale-[0.98]",
        highlight && "border-maybe/60",
        plan.status === "cancelled" && "opacity-70",
      )}
    >
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-2xl text-2xl transition-transform duration-300 motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-6",
          tileTone(plan.id),
        )}
        aria-hidden
      >
        {plan.emoji ?? "✨"}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <h3
            className={cn(
              "truncate text-base font-bold",
              plan.status === "cancelled" && "line-through",
            )}
          >
            {plan.title}
          </h3>
          {myRsvp === "pending" && plan.status !== "cancelled" ? (
            <Badge variant="maybe">Responde</Badge>
          ) : null}
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <CalendarDays className="size-4 shrink-0" aria-hidden />
          <span className="truncate">
            {formatPlanDate(plan.starts_at, { allDay: plan.all_day, short: true })}
          </span>
        </p>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Users className="size-4 shrink-0" aria-hidden />
          <span className="truncate">{attendanceSummary(participants)}</span>
        </p>
      </div>
      <div className="flex flex-col items-end gap-2">
        <PlanStatusBadge status={plan.status} />
        <ChevronRight
          className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </div>
    </Link>
  );
}
