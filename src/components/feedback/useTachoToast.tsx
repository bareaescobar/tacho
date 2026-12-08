"use client";

import { useMemo } from "react";
import { toast } from "sonner";

import { TachoFace } from "@/components/tacho/Tacho";
import { useSaleroLevel } from "@/components/tacho/VoiceProvider";
import { voice, type VoiceKey } from "@/content/voice/es";
import { pickLine } from "@/lib/voice/pick";

/** Muestra un aviso con la cara de Tacho y una de sus frases. */
export function useTachoToast() {
  const level = useSaleroLevel();
  return useMemo(() => {
    const show = (key: VoiceKey, options?: { id?: string }) => {
      toast(pickLine(voice[key], level), {
        id: options?.id,
        icon: <TachoFace size="xs" decorative className="size-9" />,
      });
    };
    /** Error ya redactado (amable): se enseña tal cual, con Tacho. */
    const error = (message?: string) => {
      toast.error(message || "Algo ha fallado. Inténtalo otra vez.", {
        icon: <TachoFace size="xs" decorative className="size-9" />,
      });
    };
    return Object.assign(show, { error });
  }, [level]);
}
