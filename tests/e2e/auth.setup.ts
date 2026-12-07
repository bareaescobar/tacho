import { createServerClient } from "@supabase/ssr";
import { test as setup } from "@playwright/test";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

export const AUTH_FILE = path.join("playwright", ".auth", "user.json");

/**
 * Inicia sesión una sola vez con el usuario de pruebas (E2E_EMAIL/E2E_PASSWORD)
 * usando @supabase/ssr en Node, y guarda las cookies para todos los tests.
 * Deja el perfil completo para que no salte el onboarding.
 */
setup("sesión del usuario de pruebas", async ({ baseURL }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  setup.skip(!url || !key || !email || !password, "Faltan variables E2E_* o de Supabase");

  const jar = new Map<string, string>();
  const supabase = createServerClient(url!, key!, {
    cookies: {
      getAll: () => [...jar].map(([name, value]) => ({ name, value })),
      setAll: (cookies) => {
        for (const { name, value } of cookies) {
          if (value) jar.set(name, value);
          else jar.delete(name);
        }
      },
    },
  });

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email!,
    password: password!,
  });
  if (error || !data.user) throw error ?? new Error("Sin usuario");

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ display_name: "Prueba E2E", onboarded_at: new Date().toISOString() })
    .eq("id", data.user.id);
  if (profileError) throw profileError;

  const { hostname } = new URL(baseURL!);
  const cookies = [...jar].map(([name, value]) => ({
    name,
    value,
    domain: hostname,
    path: "/",
    expires: Math.floor(Date.now() / 1000) + 3600,
    httpOnly: false,
    secure: false,
    sameSite: "Lax" as const,
  }));
  cookies.push({ ...cookies[0], name: "tacho_welcomed", value: "1" });

  mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  writeFileSync(AUTH_FILE, JSON.stringify({ cookies, origins: [] }, null, 2));
});
