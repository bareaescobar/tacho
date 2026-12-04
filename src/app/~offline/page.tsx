import type { Metadata } from "next";

import { TachoSays } from "@/components/tacho/TachoSays";
import { RetryButton } from "@/components/RetryButton";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Sin conexión" };

/** Página que sirve el service worker cuando no hay red ni copia en caché. */
export default async function OfflinePage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-tiles px-6">
      <TachoSays pose="triste" action={<RetryButton />}>
        {await sayLine("offline")}
      </TachoSays>
    </main>
  );
}
