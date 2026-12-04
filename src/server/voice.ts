import "server-only";

import { cookies } from "next/headers";

import { voice, type VoiceKey } from "@/content/voice/es";
import { SALERO_COOKIE } from "@/lib/preferences/cookies";
import { pickLine, toSaleroLevel, type SaleroLevel } from "@/lib/voice/pick";

/**
 * Nivel de salero del usuario. En H0 vive en una cookie del dispositivo;
 * a partir de H1 se podrá guardar también en el perfil.
 */
export async function getSaleroLevel(): Promise<SaleroLevel> {
  const store = await cookies();
  return toSaleroLevel(store.get(SALERO_COOKIE)?.value);
}

/** Elige en el servidor una variante al azar del texto de Tacho. */
export async function sayLine(key: VoiceKey): Promise<string> {
  return pickLine(voice[key], await getSaleroLevel());
}
