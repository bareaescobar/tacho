import { NextResponse, type NextRequest } from "next/server";

import { WELCOMED_COOKIE } from "@/lib/preferences/cookies";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  // Primer arranque: Tacho se presenta antes de entrar en Inicio.
  if (request.nextUrl.pathname === "/" && !request.cookies.has(WELCOMED_COOKIE)) {
    return NextResponse.redirect(new URL("/bienvenida", request.url));
  }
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
