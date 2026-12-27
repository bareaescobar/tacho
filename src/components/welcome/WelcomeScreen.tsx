import { ArrowRight } from "lucide-react";

import { Tacho } from "@/components/tacho/Tacho";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/config/app";
import { welcome } from "@/config/welcome";
import { completeWelcome } from "@/server/preferences";
import { sayLine } from "@/server/voice";

/**
 * Tacho se presenta (PLAN.md §1b y §11). Con `gift`, el botón lleva al plan
 * regalo en vez de a Inicio.
 */
export async function WelcomeScreen({ gift = false }: { gift?: boolean }) {
  const [catchphrase, intro, howItWorks] = await Promise.all([
    sayLine("catchphrase"),
    sayLine("welcomeIntro"),
    sayLine("welcomeHowItWorks"),
  ]);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-tiles px-6 pt-safe pb-safe">
      <div className="flex w-full max-w-md flex-col items-center gap-6 py-10 text-center">
        <Tacho pose="saluda" size="xl" priority />

        <h1 className="text-3xl font-extrabold tracking-tight text-balance text-primary md:text-4xl">
          {catchphrase}
        </h1>

        <div className="flex flex-col gap-3 rounded-3xl border bg-card/90 p-5 text-card-foreground shadow-sm backdrop-blur">
          <p className="text-lg font-medium text-balance">{intro}</p>
          <p className="text-balance text-muted-foreground">{howItWorks}</p>
        </div>

        {welcome.showDedication ? (
          <figure className="w-full rounded-3xl bg-accent p-5 text-left text-accent-foreground">
            <figcaption className="mb-1 text-sm font-semibold">Para {welcome.to}</figcaption>
            <blockquote className="text-base text-balance">{welcome.message}</blockquote>
            <p className="mt-2 text-right text-sm font-semibold">— {welcome.from}</p>
          </figure>
        ) : null}

        <form action={completeWelcome} className="w-full">
          {gift ? <input type="hidden" name="regalo" value="1" /> : null}
          <Button type="submit" size="lg" className="w-full text-base">
            {gift ? "Abrir mi regalo" : "Empezar"}
            <ArrowRight className="size-5" aria-hidden />
          </Button>
        </form>
        <p className="text-xs text-muted-foreground">{APP_NAME} funciona en el móvil y en el PC.</p>
      </div>
    </main>
  );
}
