import Link from "next/link";

import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { sayLine } from "@/server/voice";

export default async function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <TachoSays
        pose="piensa"
        action={
          <Button asChild size="lg">
            <Link href="/">Ir al inicio</Link>
          </Button>
        }
      >
        {await sayLine("notFound")}
      </TachoSays>
    </main>
  );
}
