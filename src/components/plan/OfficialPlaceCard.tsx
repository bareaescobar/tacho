import { MapPin, Navigation, Plus } from "lucide-react";
import Link from "next/link";

import { CopyButton } from "@/components/CopyButton";
import { Badge } from "@/components/ui/badge";
import { MiniMap } from "@/components/plan/MiniMap";
import { Button } from "@/components/ui/button";
import { mapLinks, placeQuery } from "@/lib/maps";
import { PLACE_KIND_LABEL, type PlaceKind } from "@/lib/plans/place-schema";
import type { PlaceView } from "@/server/plans";

/** Lugar oficial destacado con botones de mapas (PLAN.md §6.2 punto 2). */
export function OfficialPlaceCard({
  planId,
  place,
  changedLabel,
  canAdd,
  isOrganizer,
}: {
  planId: string;
  place: PlaceView | null;
  changedLabel: string | null;
  canAdd: boolean;
  isOrganizer: boolean;
}) {
  if (!place) {
    return (
      <section
        aria-label="Lugar"
        className="flex items-center gap-3 rounded-2xl border border-dashed bg-card p-4 text-card-foreground"
      >
        <MapPin className="size-6 shrink-0 text-muted-foreground" aria-hidden />
        <p className="flex-1 text-sm text-muted-foreground">Todavía no hay sitio.</p>
        {canAdd ? (
          <Button asChild variant="outline">
            <Link href={`/plan/${planId}/lugar`}>
              <Plus aria-hidden />
              {isOrganizer ? "Añadir lugar" : "Proponer sitio"}
            </Link>
          </Button>
        ) : null}
      </section>
    );
  }

  const links = mapLinks({
    name: place.name,
    address: place.address,
    lat: place.lat,
    lng: place.lng,
    mapsUrl: place.maps_url,
  });

  return (
    <section
      aria-label="Lugar oficial"
      className="flex flex-col gap-4 rounded-2xl border-2 border-primary/30 bg-card p-4 text-card-foreground shadow-sm"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <MapPin className="size-6" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg leading-tight font-bold">{place.name}</h2>
            {changedLabel ? <Badge variant="maybe">{changedLabel}</Badge> : null}
          </div>
          {place.address ? <p className="text-sm text-muted-foreground">{place.address}</p> : null}
          {place.kind !== "venue" ? (
            <p className="text-xs font-semibold text-muted-foreground">
              {PLACE_KIND_LABEL[place.kind as PlaceKind]}
            </p>
          ) : null}
          {place.notes ? <p className="text-sm">{place.notes}</p> : null}
        </div>
      </div>

      {place.lat !== null && place.lng !== null ? (
        <MiniMap lat={place.lat} lng={place.lng} name={place.name} href={links.google} />
      ) : null}

      <div className="grid grid-cols-2 gap-2 2xl:grid-cols-4">
        <Button asChild variant="outline">
          <a href={links.google} target="_blank" rel="noopener noreferrer">
            <Navigation aria-hidden />
            Google Maps
          </a>
        </Button>
        <Button asChild variant="outline">
          <a href={links.apple} target="_blank" rel="noopener noreferrer">
            Apple Maps
          </a>
        </Button>
        <Button asChild variant="outline">
          <a href={links.waze} target="_blank" rel="noopener noreferrer">
            Waze
          </a>
        </Button>
        <CopyButton variant="outline" text={placeQuery(place)} label="Copiar dirección" />
      </div>
    </section>
  );
}
