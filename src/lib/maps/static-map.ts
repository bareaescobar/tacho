/**
 * Mini mapa estático sin APIs de pago (PLAN.md §6.3, H16): se compone con
 * teselas de OpenStreetMap alrededor del punto. Lógica pura.
 */

export const TILE_SIZE = 256;
export const OSM_TILE_URL = "https://tile.openstreetmap.org";
export const OSM_ATTRIBUTION = "© OpenStreetMap";

/** Posición en píxeles "mundo" a un zoom dado (Web Mercator). */
export function worldPixel(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = TILE_SIZE * 2 ** zoom;
  const clamped = Math.max(-85.05112878, Math.min(85.05112878, lat));
  const sin = Math.sin((clamped * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

export type MapTile = { url: string; left: number; top: number };

/**
 * Teselas que cubren un recuadro de `width`×`height` px centrado en el punto.
 * `left`/`top` son la posición de cada tesela dentro del recuadro.
 */
export function staticMapTiles(
  lat: number,
  lng: number,
  { zoom = 16, width = 320, height = 160 }: { zoom?: number; width?: number; height?: number } = {},
): MapTile[] {
  const center = worldPixel(lat, lng, zoom);
  const originX = center.x - width / 2;
  const originY = center.y - height / 2;
  const n = 2 ** zoom;
  const tiles: MapTile[] = [];
  const firstX = Math.floor(originX / TILE_SIZE);
  const firstY = Math.floor(originY / TILE_SIZE);
  const lastX = Math.floor((originX + width - 1) / TILE_SIZE);
  const lastY = Math.floor((originY + height - 1) / TILE_SIZE);
  for (let ty = firstY; ty <= lastY; ty++) {
    if (ty < 0 || ty >= n) continue;
    for (let tx = firstX; tx <= lastX; tx++) {
      const wrapped = ((tx % n) + n) % n;
      tiles.push({
        url: `${OSM_TILE_URL}/${zoom}/${wrapped}/${ty}.png`,
        left: Math.round(tx * TILE_SIZE - originX),
        top: Math.round(ty * TILE_SIZE - originY),
      });
    }
  }
  return tiles;
}
