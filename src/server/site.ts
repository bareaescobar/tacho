import "server-only";

import { headers } from "next/headers";

/**
 * URL base de la web para los enlaces de vuelta del login.
 * Usa NEXT_PUBLIC_SITE_URL si existe; si no, el host de la petición
 * (sirve también para las URLs de preview de Vercel).
 */
export async function getSiteUrl(): Promise<string> {
  const fixed = process.env.NEXT_PUBLIC_SITE_URL;
  if (fixed) return fixed.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto =
    h.get("x-forwarded-proto") ??
    (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
