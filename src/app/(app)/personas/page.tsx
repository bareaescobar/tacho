import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CreateCrewForm } from "@/components/crews/CrewForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { UserAvatar } from "@/components/profile/UserAvatar";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { getSession } from "@/server/auth";
import { getMyCrews } from "@/server/crews";
import { getKnownPeople } from "@/server/plans";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Personas" };

/** Personas (PLAN.md §6.13): cuadrillas y gente con la que quedas. */
export default async function PeoplePage() {
  const [{ user }, crews, known] = await Promise.all([
    getSession(),
    getMyCrews(),
    getKnownPeople(),
  ]);
  const isGuest = user?.isAnonymous ?? true;
  const empty = crews.length === 0 && known.length === 0;

  return (
    <>
      <PageHeader
        title="Personas"
        description="Tus cuadrillas y la gente con la que más quedas."
        tacho={empty ? undefined : await sayLine("tipPeople")}
      />
      {empty ? (
        <TachoSays pose="saluda" className="py-6">
          {await sayLine("emptyPeople")}
        </TachoSays>
      ) : null}

      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <section aria-labelledby="crews-title" className="flex flex-col gap-3">
          <h2 id="crews-title" className="text-lg font-bold">
            Cuadrillas
          </h2>
          {crews.length > 0 ? (
            <ul className="flex flex-col gap-2">
              {crews.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/personas/cuadrilla/${c.id}`}
                    className="flex min-h-16 items-center gap-3 rounded-2xl border bg-card p-3 text-card-foreground shadow-sm transition-colors outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <span
                      aria-hidden
                      className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-2xl"
                    >
                      {c.emoji || "🫂"}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate font-bold">{c.name}</span>
                      <span className="truncate text-sm text-muted-foreground">
                        {c.members.length === 1 ? "1 persona" : `${c.members.length} personas`} ·{" "}
                        {c.members.map((m) => (m.isMe ? "tú" : m.name.split(" ")[0])).join(", ")}
                      </span>
                    </span>
                    <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}

          {isGuest ? (
            <p className="rounded-2xl border bg-card p-4 text-sm text-muted-foreground">
              Para crear cuadrillas necesitas una cuenta.{" "}
              <Link
                href="/perfil"
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                Crear cuenta
              </Link>
            </p>
          ) : (
            <details
              className="group rounded-2xl border bg-card p-4 text-card-foreground shadow-sm"
              open={crews.length === 0}
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold">
                <Plus className="size-5 text-primary" aria-hidden />
                Nueva cuadrilla
              </summary>
              <div className="pt-3">
                <CreateCrewForm />
              </div>
            </details>
          )}
        </section>

        {known.length > 0 ? (
          <section aria-labelledby="known-title" className="flex flex-col gap-3">
            <h2 id="known-title" className="text-lg font-bold">
              Gente con la que quedas
            </h2>
            <ul className="flex flex-col gap-2">
              {known.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/personas/${p.id}`}
                    className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card p-2 pr-3 text-card-foreground transition-colors outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    <UserAvatar name={p.name} src={p.avatarUrl} />
                    <span className="flex-1 truncate font-semibold">{p.name}</span>
                    <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
            <Button asChild variant="outline">
              <Link href="/nuevo">Nuevo plan</Link>
            </Button>
          </section>
        ) : null}
      </div>
    </>
  );
}
