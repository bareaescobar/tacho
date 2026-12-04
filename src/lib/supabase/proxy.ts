import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabaseEnv } from "./env";
import type { Database } from "./types";

/**
 * Refresca la sesión de Supabase en cada petición (lo llama `src/proxy.ts`).
 * Si Supabase aún no está configurado, deja pasar la petición sin más.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const env = getSupabaseEnv();
  if (!env) return response;

  const supabase = createServerClient<Database>(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // No metas código entre createServerClient y getClaims: puede cerrar sesiones al azar.
  try {
    await supabase.auth.getClaims();
  } catch (error) {
    console.error("[supabase] No se pudo refrescar la sesión:", error);
  }

  return response;
}
