"use server";

import { redirect } from "next/navigation";

import { safeNextPath } from "@/lib/auth/redirect";
import { emailSchema } from "@/lib/profile/schema";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/server/site";

export type MagicLinkState =
  { status: "idle" } | { status: "sent"; email: string } | { status: "error"; message: string };

async function callbackUrl(next: string) {
  const site = await getSiteUrl();
  const safe = safeNextPath(next);
  return `${site}/auth/callback${safe === "/" ? "" : `?next=${encodeURIComponent(safe)}`}`;
}

function friendlyAuthError(error: { message?: string; status?: number; code?: string }) {
  const msg = (error.message ?? "").toLowerCase();
  if (
    error.status === 429 ||
    msg.includes("rate limit") ||
    error.code === "over_email_send_rate_limit"
  ) {
    return "Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.";
  }
  if (msg.includes("signups not allowed") || msg.includes("not allowed")) {
    return "Ahora mismo no se pueden crear cuentas nuevas.";
  }
  return "No hemos podido enviarte el enlace. Inténtalo otra vez.";
}

/** Enlace mágico por correo. */
export async function requestMagicLink(
  _prev: MagicLinkState,
  formData: FormData,
): Promise<MagicLinkState> {
  const parsed = emailSchema.safeParse(formData.get("email") ?? "");
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data,
    options: {
      emailRedirectTo: await callbackUrl(String(formData.get("next") ?? "/")),
      shouldCreateUser: true,
    },
  });
  if (error) {
    console.error("[auth] signInWithOtp:", error);
    return { status: "error", message: friendlyAuthError(error) };
  }
  return { status: "sent", email: parsed.data };
}

/** Entrar con Google (OAuth). */
export async function signInWithGoogle(formData: FormData) {
  const next = String(formData.get("next") ?? "/");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: await callbackUrl(next) },
  });
  if (error || !data.url) {
    console.error("[auth] signInWithOAuth(google):", error);
    redirect("/entrar?error=google");
  }
  redirect(data.url);
}

/**
 * Sesión anónima para invitados que responden desde un enlace (H4).
 * Devuelve el id del usuario, que luego se vincula a su participante.
 */
export async function signInAsGuest(): Promise<{ userId: string } | { error: string }> {
  const supabase = await createClient();
  const { data: existing } = await supabase.auth.getClaims();
  if (existing?.claims?.sub) return { userId: existing.claims.sub };

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    console.error("[auth] signInAnonymously:", error);
    return { error: "No hemos podido prepararte el acceso. Inténtalo otra vez." };
  }
  return { userId: data.user.id };
}

/** Invitado → cuenta completa con su correo (le llega un enlace de confirmación). */
export async function upgradeGuestWithEmail(
  _prev: MagicLinkState,
  formData: FormData,
): Promise<MagicLinkState> {
  const parsed = emailSchema.safeParse(formData.get("email") ?? "");
  if (!parsed.success) return { status: "error", message: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser(
    { email: parsed.data },
    { emailRedirectTo: await callbackUrl("/perfil") },
  );
  if (error) {
    console.error("[auth] updateUser(email):", error);
    const taken = (error.message ?? "").toLowerCase().includes("already");
    return {
      status: "error",
      message: taken
        ? "Ese correo ya tiene cuenta. Cierra sesión y entra con él."
        : friendlyAuthError(error),
    };
  }
  return { status: "sent", email: parsed.data };
}

/** Invitado → cuenta completa vinculando Google. */
export async function linkGoogle() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.linkIdentity({
    provider: "google",
    options: { redirectTo: await callbackUrl("/perfil") },
  });
  if (error || !data.url) {
    console.error("[auth] linkIdentity(google):", error);
    redirect("/perfil?error=google");
  }
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) console.error("[auth] signOut:", error);
  redirect("/entrar");
}
