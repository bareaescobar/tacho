/** Playlist colaborativa (H22): enlaces universales, sin APIs. */

export function songSearchLinks(title: string): { spotify: string; youtube: string } {
  const q = encodeURIComponent(title.trim());
  return {
    spotify: `https://open.spotify.com/search/${q}`,
    youtube: `https://www.youtube.com/results?search_query=${q}`,
  };
}

const SERVICES: [RegExp, string][] = [
  [/(^|\.)spotify\.com$/, "Spotify"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
  [/(^|\.)music\.apple\.com$/, "Apple Music"],
  [/(^|\.)deezer\.com$/, "Deezer"],
  [/(^|\.)soundcloud\.com$/, "SoundCloud"],
];

/** Solo https y como mucho 500 caracteres; si no, null. */
export function normalizeSongUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.protocol = "https:";
    const out = url.toString();
    return out.length <= 500 ? out : null;
  } catch {
    return null;
  }
}

export function songService(url: string | null): string | null {
  if (!url) return null;
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    return SERVICES.find(([re]) => re.test(host))?.[1] ?? null;
  } catch {
    return null;
  }
}
