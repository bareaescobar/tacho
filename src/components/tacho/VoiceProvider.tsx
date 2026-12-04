"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { voice, type VoiceKey } from "@/content/voice/es";
import { DEFAULT_SALERO, lineAt, pickLine, type SaleroLevel } from "@/lib/voice/pick";

const VoiceContext = createContext<SaleroLevel>(DEFAULT_SALERO);

export function VoiceProvider({ level, children }: { level: SaleroLevel; children: ReactNode }) {
  return <VoiceContext.Provider value={level}>{children}</VoiceContext.Provider>;
}

export function useSaleroLevel(): SaleroLevel {
  return useContext(VoiceContext);
}

/**
 * Texto de Tacho para componentes de cliente. Se elige una variante al azar
 * una sola vez por montaje. Úsalo en un elemento con `suppressHydrationWarning`
 * si el componente también se renderiza en el servidor.
 */
export function useVoiceLine(key: VoiceKey): string {
  const level = useSaleroLevel();
  const [text] = useState(() => pickLine(voice[key], level));
  return text;
}

/** Variante por índice (para textos que rotan, como los de carga). */
export function useVoiceLineAt(key: VoiceKey, index: number): string {
  return lineAt(voice[key], useSaleroLevel(), index);
}
