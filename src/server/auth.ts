import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

import { loginPath } from "@/lib/auth/redirect";
import { needsOnboarding } from "@/lib/profile/schema";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/types";

export type Profile = Tables<"profiles">;

export type SessionUser = {
  id: string;
  email: string | null;
  isAnonymous: boolean;
};

export type Session = { user: SessionUser | null; profile: Profile | null };

/** Cabecera que pone `src/proxy.ts` con la ruta pedida (para volver tras el login). */
export const PATHNAME_HEADER = "x-tacho-pathname";

/**
 * Usuario y perfil de la petición actual (memorizado por petición).
 * Valida el JWT con `getClaims`, nunca se fía solo de la cookie.
 */
export const getSession = cache(async (): Promise<Session> => {
  if (!getSupabaseEnv()) return { user: null, profile: null };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  // Sin sesión no es un error: solo registramos fallos reales.
  if (error && error.name !== "AuthSessionMissingError") console.error("[auth] getClaims:", error);
  const claims = data?.claims;
  if (!claims?.sub) return { user: null, profile: null };

  const user: SessionUser = {
    id: claims.sub,
    email: typeof claims.email === "string" && claims.email ? claims.email : null,
    isAnonymous: claims.is_anonymous === true,
  };

  // RPC: el teléfono no se puede leer por la tabla (privacidad, ver migración de planes).
  const { data: profile, error: profileError } = await supabase.rpc("get_my_profile").maybeSingle();
  if (profileError) console.error("[auth] No se pudo leer el perfil:", profileError);

  return { user, profile: profile ?? null };
});

async function currentPath(): Promise<string> {
  return (await headers()).get(PATHNAME_HEADER) ?? "/";
}

/** Exige sesión; si no hay, manda a /entrar y vuelve después. */
export async function requireUser(): Promise<{ user: SessionUser; profile: Profile | null }> {
  const session = await getSession();
  if (!session.user) redirect(loginPath(await currentPath()));
  return { user: session.user, profile: session.profile };
}

/** Exige sesión y perfil completo (nombre). Si falta, al onboarding. */
export async function requireOnboardedProfile(): Promise<{ user: SessionUser; profile: Profile }> {
  const { user, profile } = await requireUser();
  if (!profile || needsOnboarding(profile)) {
    const next = await currentPath();
    redirect(next === "/" ? "/onboarding" : `/onboarding?next=${encodeURIComponent(next)}`);
  }
  return { user, profile };
}
