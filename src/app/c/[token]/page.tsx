import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { JoinCrewButton } from "@/components/crews/JoinCrewButton";
import { Tacho } from "@/components/tacho/Tacho";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/config/app";
import { getSession } from "@/server/auth";
import { getCrewInvite } from "@/server/crews";
import { sayLine } from "@/server/voice";

export async function generateMetadata({ params }: PageProps<"/c/[token]">): Promise<Metadata> {
  const invite = await getCrewInvite((await params).token);
  return {
    title: invite ? `Únete a ${invite.name}` : "Cuadrilla",
    robots: { index: false },
  };
}

/** Enlace para unirse a una cuadrilla (PLAN.md §6.13). */
export default async function CrewJoinPage({ params }: PageProps<"/c/[token]">) {
  const { token } = await params;
  const [invite, { user }] = await Promise.all([getCrewInvite(token), getSession()]);

  if (!invite) {
    return (
      <Shell>
        <TachoSays
          pose="piensa"
          action={
            <Button asChild size="lg">
              <Link href="/">Ir a {APP_NAME}</Link>
            </Button>
          }
        >
          Este enlace ya no vale. Pide uno nuevo a tu cuadrilla.
        </TachoSays>
      </Shell>
    );
  }
  if (user && invite.isMember) redirect(`/personas/cuadrilla/${invite.crewId}`);

  const needsAccount = !user || user.isAnonymous;
  const others = invite.memberCount - invite.members.length;

  return (
    <Shell>
      <div className="flex items-center gap-3">
        <Tacho pose="saluda" size="md" decorative priority />
        <p className="rounded-2xl border bg-card px-4 py-3 text-base font-medium text-balance text-card-foreground shadow-sm">
          {await sayLine("crewInviteHello")}
        </p>
      </div>
      <article className="flex flex-col gap-4 rounded-3xl border bg-card p-5 text-card-foreground shadow-sm">
        <header className="flex items-center gap-4">
          <span
            aria-hidden
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-secondary text-3xl"
          >
            {invite.emoji || "🫂"}
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-balance">{invite.name}</h1>
            <p className="text-sm text-muted-foreground">
              {invite.members.join(", ")}
              {others > 0 ? ` y ${others} más` : ""}
            </p>
          </div>
        </header>
        {needsAccount ? (
          <div className="flex flex-col gap-2">
            <Button asChild size="lg">
              <Link href={`/entrar?next=${encodeURIComponent(`/c/${token}`)}`}>
                Entrar para unirme
              </Link>
            </Button>
            <p className="text-xs text-muted-foreground">
              Las cuadrillas necesitan una cuenta para que te encuentren en sus planes.
            </p>
          </div>
        ) : (
          <JoinCrewButton token={token} />
        )}
      </article>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-tiles px-4 pt-safe pb-safe">
      <div className="flex w-full max-w-lg flex-col gap-5 py-8">{children}</div>
    </main>
  );
}
