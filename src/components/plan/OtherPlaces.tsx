"use client";

import { Plus, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { mapLinks } from "@/lib/maps";
import { PLACE_KIND_LABEL, type PlaceKind } from "@/lib/plans/place-schema";
import type { PlaceView } from "@/server/plans";
import { deletePlace, setOfficialPlace } from "@/server/place-actions";

/** Lugares propuestos (no oficiales): paradas, punto de encuentro, alternativas. */
export function OtherPlaces({
  planId,
  places,
  myUserId,
  isOrganizer,
  canAdd,
  hasOfficial,
}: {
  planId: string;
  places: PlaceView[];
  myUserId: string;
  isOrganizer: boolean;
  canAdd: boolean;
  hasOfficial: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (!r.ok) setError(r.message ?? "Ha fallado algo.");
    });
  }

  if (places.length === 0 && !(hasOfficial && canAdd)) return null;

  return (
    <section aria-labelledby="otros-lugares" className="flex flex-col gap-2">
      {places.length > 0 ? (
        <h2 id="otros-lugares" className="text-sm font-semibold text-muted-foreground">
          Otros sitios
        </h2>
      ) : null}
      <ul className="flex flex-col gap-2">
        {places.map((p) => {
          const canDelete = isOrganizer || p.created_by === myUserId;
          return (
            <li key={p.id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
              <div className="flex min-w-0 flex-1 flex-col">
                <a
                  href={
                    mapLinks({
                      name: p.name,
                      address: p.address,
                      lat: p.lat,
                      lng: p.lng,
                      mapsUrl: p.maps_url,
                    }).google
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate font-semibold underline-offset-4 hover:underline"
                >
                  {p.name}
                </a>
                <span className="truncate text-xs text-muted-foreground">
                  {PLACE_KIND_LABEL[p.kind as PlaceKind]}
                  {p.address ? ` · ${p.address}` : ""}
                </span>
              </div>
              {isOrganizer ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => run(() => setOfficialPlace(planId, p.id))}
                >
                  <Star aria-hidden />
                  Hacer oficial
                </Button>
              ) : null}
              {canDelete ? (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  disabled={pending}
                  aria-label={`Quitar ${p.name}`}
                  onClick={() => run(() => deletePlace(planId, p.id))}
                >
                  <Trash2 aria-hidden />
                </Button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {hasOfficial && canAdd ? (
        <Button asChild variant="ghost" className="w-fit">
          <Link href={`/plan/${planId}/lugar`}>
            <Plus aria-hidden />
            {isOrganizer ? "Añadir otro sitio" : "Proponer otro sitio"}
          </Link>
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
