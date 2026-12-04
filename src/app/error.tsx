"use client";

import { useEffect } from "react";

import { RetryButton } from "@/components/RetryButton";
import { TachoSays } from "@/components/tacho/TachoSays";
import { useVoiceLine } from "@/components/tacho/VoiceProvider";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const text = useVoiceLine("genericError");

  useEffect(() => {
    // Mensaje amable para el usuario; el detalle, en la consola.
    console.error("[app] Error no controlado:", error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <TachoSays pose="triste" action={<RetryButton onRetry={retry} />}>
        <span suppressHydrationWarning>{text}</span>
      </TachoSays>
    </main>
  );
}
