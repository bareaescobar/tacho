import type { Metadata } from "next";
import Link from "next/link";

import { CravingForm } from "@/components/cravings/CravingForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { cravingTimeOptions } from "@/lib/cravings";
import { toPickable } from "@/lib/people/contacts";
import { getSession } from "@/server/auth";
import { getFriends } from "@/server/contacts";
import { getMyCrews } from "@/server/crews";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Me apetece…" };

/** "Me apetece…" (PLAN.md §6.15). */
export default async function CravingPage({ searchParams }: PageProps<"/me-apetece">) {
  const [{ cuadrilla }, crews, friends, intro, { user }] = await Promise.all([
    searchParams,
    getMyCrews(),
    getFriends(),
    sayLine("cravingIntro"),
    getSession(),
  ]);
  const timeOptions = cravingTimeOptions(new Date());
  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: "/", label: "a Planes" }}
        title="Me apetece…"
        description="Un plan rápido, sin compromiso."
      />
      {user?.isAnonymous ? (
        <TachoSays
          pose="piensa"
          action={
            <Button asChild size="lg">
              <Link href="/perfil">Crear cuenta</Link>
            </Button>
          }
        >
          Para lanzar un «Me apetece…» necesitas una cuenta.
        </TachoSays>
      ) : timeOptions.length === 0 ? (
        <TachoSays pose="duerme">Ya es muy tarde para hoy. ¡Mañana más!</TachoSays>
      ) : (
        <div className="flex flex-col gap-5">
          <TachoSays pose="contento">{intro}</TachoSays>
          <div className="rounded-3xl border bg-card/60 p-4 md:p-6">
            <CravingForm
              crews={crews.map((c) => ({ id: c.id, name: c.name, emoji: c.emoji }))}
              friends={friends.map(toPickable)}
              timeOptions={timeOptions}
              initialCrewId={typeof cuadrilla === "string" ? cuadrilla : undefined}
            />
          </div>
        </div>
      )}
    </div>
  );
}
