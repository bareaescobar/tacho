import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";

import { safeNextPath } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: readonly EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

/**
 * Vuelta del login: enlace mágico (PKCE `code` o `token_hash`) y Google.
 * Tras crear la sesión, sigue a `next` (solo rutas internas).
 */
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const next = safeNextPath(url.searchParams.get("next"));
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;

  const fail = (reason: unknown) => {
    console.error("[auth] Callback fallido:", reason);
    return NextResponse.redirect(new URL("/entrar?error=link", url.origin));
  };

  if (url.searchParams.get("error")) {
    return fail(url.searchParams.get("error_description") ?? url.searchParams.get("error"));
  }

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return fail(error);
  } else if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (error) return fail(error);
  } else {
    return fail("Faltan parámetros");
  }

  return NextResponse.redirect(new URL(next, url.origin));
}
