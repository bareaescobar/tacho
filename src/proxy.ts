import { NextResponse, type NextRequest } from "next/server";

import { WELCOMED_COOKIE } from "@/lib/preferences/cookies";
import { updateSession } from "@/lib/supabase/proxy";

/** Debe coincidir con PATHNAME_HEADER de src/server/auth.ts. */
const PATHNAME_HEADER = "x-tacho-pathname";

export async function proxy(request: NextRequest) {
  // Primer arranque: Tacho se presenta antes de entrar en Inicio.
  if (request.nextUrl.pathname === "/" && !request.cookies.has(WELCOMED_COOKIE)) {
    return NextResponse.redirect(new URL("/bienvenida", request.url));
  }

  // Para poder volver a esta ruta después del login.
  request.headers.set(PATHNAME_HEADER, request.nextUrl.pathname + request.nextUrl.search);
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Todo menos estáticos, imágenes, iconos, la mascota, el service worker
     * y el manifest.
     */
    "/((?!_next/static|_next/image|serwist|icons|tacho|manifest.webmanifest|icon.svg|apple-icon.png|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
