/**
 * Búsqueda de sitios con Photon (OpenStreetMap), gratis y sin clave.
 * https://photon.komoot.io — los datos son © colaboradores de OpenStreetMap.
 * Lógica pura: construir la URL y convertir la respuesta en sugerencias.
 */

export const PHOTON_ENDPOINT = "https://photon.komoot.io/api/";
export const OSM_ATTRIBUTION = "Datos © colaboradores de OpenStreetMap";

export type PlaceSuggestion = {
  id: string;
  name: string;
  address: string | null;
  lat: number;
  lng: number;
};

export function photonSearchUrl(
  query: string,
  options: { bias?: { lat: number; lng: number }; limit?: number } = {},
): string | null {
  const q = query.trim().replace(/\s+/g, " ");
  if (q.length < 3) return null;
  const params = new URLSearchParams({ q, limit: String(options.limit ?? 6) });
  if (options.bias) {
    params.set("lat", String(options.bias.lat));
    params.set("lon", String(options.bias.lng));
  }
  return `${PHOTON_ENDPOINT}?${params.toString()}`;
}

type PhotonFeature = {
  geometry?: { type?: string; coordinates?: unknown };
  properties?: Record<string, unknown>;
};

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** "Calle Betis 12, Sevilla" a partir de las propiedades de Photon. */
function addressOf(p: Record<string, unknown>, skipStreet: boolean): string | null {
  const street = str(p.street);
  const number = str(p.housenumber);
  const city = str(p.city) ?? str(p.town) ?? str(p.village) ?? str(p.county);
  const parts: string[] = [];
  if (street && !skipStreet) parts.push(number ? `${street} ${number}` : street);
  if (city) parts.push(city);
  else if (str(p.state)) parts.push(str(p.state)!);
  return parts.length ? parts.join(", ") : null;
}

export function parsePhotonResponse(json: unknown): PlaceSuggestion[] {
  const features = (json as { features?: PhotonFeature[] } | null)?.features;
  if (!Array.isArray(features)) return [];
  const out: PlaceSuggestion[] = [];
  const seen = new Set<string>();

  for (const f of features) {
    const coords = f.geometry?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;
    const [lng, lat] = coords.map(Number);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;
    const p = f.properties ?? {};

    let name = str(p.name);
    let skipStreet = false;
    if (!name) {
      // Calles y portales sin nombre propio: el nombre es la dirección.
      const street = str(p.street);
      if (!street) continue;
      const number = str(p.housenumber);
      name = number ? `${street} ${number}` : street;
      skipStreet = true;
    }
    const address = addressOf(p, skipStreet);
    const key = `${name}|${address}`.toLocaleLowerCase("es-ES");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: `${str(p.osm_type) ?? "x"}${String(p.osm_id ?? out.length)}`,
      name: name.slice(0, 120),
      address: address?.slice(0, 300) ?? null,
      lat,
      lng,
    });
  }
  return out;
}
