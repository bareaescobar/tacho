"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { safeGiftPath, welcome } from "@/config/welcome";
import {
  PREFERENCE_COOKIE_MAX_AGE,
  SALERO_COOKIE,
  WELCOMED_COOKIE,
} from "@/lib/preferences/cookies";
import { isSaleroLevel } from "@/lib/voice/pick";

const cookieOptions = {
  path: "/",
  maxAge: PREFERENCE_COOKIE_MAX_AGE,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
} as const;

/** Marca la bienvenida como vista y entra en la app. */
export async function completeWelcome(formData?: FormData) {
  const store = await cookies();
  store.set(WELCOMED_COOKIE, "1", cookieOptions);
  const gift = formData?.get("regalo") === "1";
  redirect(gift ? safeGiftPath(welcome.giftInvitePath) : "/");
}

/** Guarda el nivel de salero ("arte" o "normal"). */
export async function setSaleroLevel(level: string) {
  if (!isSaleroLevel(level)) {
    console.error("[preferences] Nivel de salero no válido:", level);
    return;
  }
  const store = await cookies();
  store.set(SALERO_COOKIE, level, cookieOptions);
  revalidatePath("/", "layout");
}
