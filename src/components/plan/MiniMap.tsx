import { MapPin } from "lucide-react";

import { OSM_ATTRIBUTION, staticMapTiles, TILE_SIZE } from "@/lib/maps/static-map";

const WIDTH = 720;
const HEIGHT = 160;

/**
 * Mini mapa estático (PLAN.md §6.3): teselas de OpenStreetMap centradas en
 * el sitio, sin APIs de pago ni JavaScript. Al tocarlo se abre el mapa.
 */
export function MiniMap({
  lat,
  lng,
  name,
  href,
  zoom = 16,
}: {
  lat: number;
  lng: number;
  name: string;
  href: string;
  zoom?: number;
}) {
  const tiles = staticMapTiles(lat, lng, { zoom, width: WIDTH, height: HEIGHT });
  return (
    <div className="relative h-40 overflow-hidden rounded-xl border bg-secondary">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Ver ${name} en el mapa`}
        className="absolute inset-0 block outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <div
          aria-hidden
          className="absolute top-0 left-1/2 dark:brightness-75 dark:contrast-125"
          style={{ width: WIDTH, height: HEIGHT, marginLeft: -WIDTH / 2 }}
          data-testid="mini-map"
        >
          {tiles.map((t) => (
            <div
              key={t.url}
              className="absolute bg-cover"
              style={{
                left: t.left,
                top: t.top,
                width: TILE_SIZE,
                height: TILE_SIZE,
                backgroundImage: `url(${t.url})`,
              }}
            />
          ))}
        </div>
        <MapPin
          aria-hidden
          className="absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-full fill-primary text-primary-foreground drop-shadow"
        />
      </a>
      <a
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener noreferrer"
        className="absolute right-0 bottom-0 rounded-tl-md bg-background/80 px-1.5 text-[10px] text-foreground"
      >
        {OSM_ATTRIBUTION}
      </a>
    </div>
  );
}
