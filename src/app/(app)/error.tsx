"use client";

import Link from "next/link";
import { useEffect } from "react";

import { RetryButton } from "@/components/RetryButton";
import { TachoSays } from "@/components/tacho/TachoSays";
import { useVoiceLine } from "@/components/tacho/VoiceProvider";
import { Button } from "@/components/ui/button";

/** Error dentro de la app: se queda la navegación y se puede reintentar. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const text = useVoiceLine("genericError");

  useEffect(() => {
    console.error("[app] Error en la página:", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center py-16">
      <TachoSays
        pose="triste"
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <RetryButton onRetry={retry} />
            <Button asChild variant="ghost">
              <Link href="/">Ir al inicio</Link>
            </Button>
          </div>
        }
      >
        <span suppressHydrationWarning>{text}</span>
      </TachoSays>
    </div>
  );
}
