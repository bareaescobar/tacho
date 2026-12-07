import { format } from "date-fns";
import { es } from "date-fns/locale";
import { History } from "lucide-react";

import { inMadrid } from "@/lib/dates";
import { describeEvent } from "@/lib/plans/events";
import { cn } from "@/lib/utils";
import type { PlanEventView } from "@/server/plans";

/** Historial plegado del plan (PLAN.md §6.2, punto 9). */
export function PlanHistory({ events }: { events: PlanEventView[] }) {
  if (events.length === 0) return null;
  return (
    <details className="group rounded-2xl border bg-card p-4 text-card-foreground">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold">
        <History className="size-5 text-muted-foreground" aria-hidden />
        Historial
        <span className="text-sm font-normal text-muted-foreground">({events.length})</span>
      </summary>
      <ol className="mt-3 flex flex-col gap-3 border-l pl-4">
        {events.map((e) => {
          const { text, tone } = describeEvent(e.type, e.actorName, e.payload);
          return (
            <li key={e.id} className="flex flex-col">
              <span
                className={cn(
                  "text-sm",
                  tone === "alert" && "font-semibold text-destructive",
                  tone === "good" && "text-foreground",
                )}
              >
                {text}
              </span>
              <time dateTime={e.createdAt} className="text-xs text-muted-foreground">
                {format(inMadrid(e.createdAt), "d MMM, HH:mm", { locale: es })}
              </time>
            </li>
          );
        })}
      </ol>
    </details>
  );
}
