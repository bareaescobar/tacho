/**
 * Enlaces de mapas universales, sin APIs de pago (PLAN.md §6.3).
 * Lógica pura: sin React ni Supabase.
 */

export type PlaceLike = {
  name: string;
  address?: string | null;
  lat?: number | null;
  lng?: number | null;
  mapsUrl?: string | null;
};

export type MapLinks = { google: string; apple: string; waze: string };

const hasCoords = (p: PlaceLike): p is PlaceLike & { lat: number; lng: number } =>
  typeof p.lat === "number" && typeof p.lng === "number";

/** Texto de búsqueda: "Nombre, dirección". */
export function placeQuery(place: PlaceLike): string {
  return [place.name, place.address]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(", ");
}

export function mapLinks(place: PlaceLike): MapLinks {
  const q = encodeURIComponent(placeQuery(place));
  if (hasCoords(place)) {
    const ll = `${place.lat},${place.lng}`;
    return {
      // Si el usuario pegó un enlace de Google, es el más fiel.
      google: isGoogleMapsUrl(place.mapsUrl)
        ? place.mapsUrl!
        : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ll)}`,
      apple: `https://maps.apple.com/?ll=${ll}&q=${encodeURIComponent(place.name)}`,
      waze: `https://waze.com/ul?ll=${encodeURIComponent(ll)}&navigate=yes`,
    };
  }
  return {
    google: isGoogleMapsUrl(place.mapsUrl)
      ? place.mapsUrl!
      : `https://www.google.com/maps/search/?api=1&query=${q}`,
    apple: `https://maps.apple.com/?q=${q}`,
    waze: `https://waze.com/ul?q=${q}&navigate=yes`,
  };
}

function safeUrl(raw: string | null | undefined): URL | null {
  if (!raw) return null;
  try {
    const url = new URL(raw.trim());
    return url.protocol === "https:" || url.protocol === "http:" ? url : null;
  } catch {
    return null;
  }
}

export function isGoogleMapsUrl(raw: string | null | undefined): boolean {
  const url = safeUrl(raw);
  if (!url) return false;
  const host = url.hostname.replace(/^www\./, "");
  return (
    host === "maps.app.goo.gl" ||
    host === "goo.gl" ||
    host === "maps.google.com" ||
    (/^google\.[a-z.]+$/.test(host) && url.pathname.startsWith("/maps"))
  );
}

export function isAppleMapsUrl(raw: string | null | undefined): boolean {
  const url = safeUrl(raw);
  return !!url && url.hostname.replace(/^www\./, "") === "maps.apple.com";
}

export type ParsedMapsUrl = {
  url: string;
  provider: "google" | "apple" | "other";
  name: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
};

const decode = (s: string) => {
  try {
    return decodeURIComponent(s.replace(/\+/g, " ")).trim();
  } catch {
    return s.trim();
  }
};

const COORDS_RE = /^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/;

function coordsFrom(text: string | null | undefined): { lat: number; lng: number } | null {
  const m = text?.match(COORDS_RE);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
}

/**
 * Saca lo que se pueda de un enlace pegado (nombre, coordenadas). Los
 * enlaces cortos (maps.app.goo.gl) no llevan datos: solo se guarda la URL.
 * Devuelve null si no es una URL http(s).
 */
export function parseMapsUrl(raw: string): ParsedMapsUrl | null {
  const url = safeUrl(raw);
  if (!url) return null;
  const result: ParsedMapsUrl = {
    url: url.toString(),
    provider: isGoogleMapsUrl(raw) ? "google" : isAppleMapsUrl(raw) ? "apple" : "other",
    name: null,
    address: null,
    lat: null,
    lng: null,
  };

  if (result.provider === "google") {
    const path = url.pathname;
    const place = path.match(/\/maps\/place\/([^/]+)/);
    if (place) result.name = decode(place[1]);
    // !3d<lat>!4d<lng> es la posición exacta del sitio; @lat,lng es el centro del mapa.
    const precise =
      path.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) ??
      raw.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
    const center = path.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    const pair = precise ?? center;
    if (pair) {
      const c = coordsFrom(`${pair[1]},${pair[2]}`);
      if (c) Object.assign(result, c);
    }
    const q = url.searchParams.get("query") ?? url.searchParams.get("q");
    if (q) {
      const c = coordsFrom(q);
      if (c && result.lat === null) Object.assign(result, c);
      else if (!c && !result.name) result.name = decode(q);
    }
  } else if (result.provider === "apple") {
    const c = coordsFrom(
      url.searchParams.get("ll") ??
        url.searchParams.get("sll") ??
        url.searchParams.get("coordinate"),
    );
    if (c) Object.assign(result, c);
    const q = url.searchParams.get("q") ?? url.searchParams.get("name");
    if (q && !coordsFrom(q)) result.name = decode(q);
    const address = url.searchParams.get("address");
    if (address) result.address = decode(address);
  }

  // "Bar La Taberna, Calle Betis 12, Sevilla" → nombre + dirección.
  if (result.name && !result.address && result.name.includes(",")) {
    const [first, ...rest] = result.name.split(",");
    result.name = first.trim();
    result.address = rest.join(",").trim() || null;
  }
  return result;
}

/** Coordenadas o texto para un punto de ruta. */
function routePoint(place: PlaceLike): string {
  return hasCoords(place) ? `${place.lat},${place.lng}` : placeQuery(place);
}

/** Google Maps permite como mucho 9 paradas intermedias en la URL universal. */
export const MAX_ROUTE_WAYPOINTS = 9;

/**
 * Ruta completa por varias paradas (itinerario). Enlace universal de Google
 * Maps: abre la app o la web. Con menos de dos paradas, null.
 */
export function routeLink(stops: readonly PlaceLike[]): string | null {
  const points = stops.map(routePoint).filter(Boolean);
  if (points.length < 2) return null;
  const origin = points[0];
  const destination = points[points.length - 1];
  const waypoints = points.slice(1, -1).slice(0, MAX_ROUTE_WAYPOINTS);
  const params = new URLSearchParams({ api: "1", origin, destination });
  if (waypoints.length) params.set("waypoints", waypoints.join("|"));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}
