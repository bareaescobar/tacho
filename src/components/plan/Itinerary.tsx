"use client";

import { ArrowDown, ArrowUp, Route, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { mapLinks, routeLink } from "@/lib/maps";
import { deletePlace, moveStop, setStopTime } from "@/server/place-actions";

export type StopView = {
  id: string;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  mapsUrl: string | null;
  time: string | null;
  mine: boolean;
};

/** Itinerario: paradas en orden, con hora y ruta completa (PLAN.md §6.3). */
export function Itinerary({
  planId,
  stops,
  isOrganizer,
  planDay,
}: {
  planId: string;
  stops: StopView[];
  isOrganizer: boolean;
  planDay: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const route = routeLink(stops);

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (!r.ok) setError(r.message ?? "Ha fallado algo.");
    });
  }

  return (
    <section
      aria-labelledby="itinerario"
      className="flex flex-col gap-3 rounded-2xl border bg-card p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="itinerario" className="font-bold">
          Itinerario
        </h2>
        {route ? (
          <Button asChild variant="outline" size="sm">
            <a href={route} target="_blank" rel="noopener noreferrer">
              <Route aria-hidden />
              Ruta completa
            </a>
          </Button>
        ) : null}
      </div>
      <ol className="flex flex-col gap-2">
        {stops.map((s, i) => {
          const canEdit = isOrganizer || s.mine;
          return (
            <li key={s.id} className="flex items-center gap-3 rounded-xl bg-secondary/60 p-2">
              <span
                className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
                aria-hidden
              >
                {i + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <a
                  href={mapLinks(s).google}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate font-semibold underline-offset-4 hover:underline"
                >
                  {s.name}
                </a>
                {canEdit && planDay ? (
                  <Input
                    type="time"
                    aria-label={`Hora de ${s.name}`}
                    className="mt-1 h-9 w-28"
                    defaultValue={s.time ?? ""}
                    disabled={pending}
                    onBlur={(e) => {
                      if (e.target.value !== (s.time ?? "")) {
                        const v = e.target.value;
                        run(() => setStopTime(planId, s.id, v, planDay));
                      }
                    }}
                  />
                ) : s.time || s.address ? (
                  <span className="truncate text-xs text-muted-foreground">
                    {[s.time, s.address].filter(Boolean).join(" · ")}
                  </span>
                ) : null}
              </div>
              {isOrganizer ? (
                <div className="flex shrink-0 items-center">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Subir ${s.name}`}
                    disabled={pending || i === 0}
                    onClick={() => run(() => moveStop(planId, s.id, -1))}
                  >
                    <ArrowUp aria-hidden />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Bajar ${s.name}`}
                    disabled={pending || i === stops.length - 1}
                    onClick={() => run(() => moveStop(planId, s.id, 1))}
                  >
                    <ArrowDown aria-hidden />
                  </Button>
                </div>
              ) : null}
              {canEdit ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Quitar ${s.name}`}
                  disabled={pending}
                  onClick={() => run(() => deletePlace(planId, s.id))}
                >
                  <Trash2 aria-hidden />
                </Button>
              ) : null}
            </li>
          );
        })}
      </ol>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
