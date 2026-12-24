import { ChevronRight, Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CreateCrewForm } from "@/components/crews/CrewForm";
import { FriendsList } from "@/components/people/FriendsList";
import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { getSession } from "@/server/auth";
import { getMyCrews } from "@/server/crews";
import { toPickable } from "@/lib/people/contacts";
import { getFriends } from "@/server/contacts";
import { getGoalNudges } from "@/server/people";
import { agoLabel } from "@/lib/people";
import { fillLine } from "@/lib/voice/pick";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Personas" };

/** Personas (PLAN.md §6.13): cuadrillas y gente con la que quedas. */
export default async function PeoplePage() {
  const [{ user }, crews, friends, nudges, nudgeText, nudgeNeverText] = await Promise.all([
    getSession(),
    getMyCrews(),
    getFriends(),
    getGoalNudges(),
    sayLine("goalNudge"),
    sayLine("goalNudgeNever"),
  ]);
  const isGuest = user?.isAnonymous ?? true;
  const empty = crews.length === 0 && friends.length === 0;

  return (
    <>
      <PageHeader
        title="Personas"
        description="Tus cuadrillas y tus amigos: la gente que añades a tus planes."
        tacho={empty ? undefined : await sayLine(friends.length > 0 ? "tipFriends" : "tipPeople")}
      />
      {empty ? (
        <TachoSays pose="saluda" className="py-6">
          {await sayLine("emptyPeople")}
        </TachoSays>
      ) : null}

      {nudges.length > 0 ? (
        <div className="mb-6 flex flex-col gap-2 md:flex-row">
          {nudges.map((n) => (
            <Link
              key={n.personId}
              href={`/personas/${n.personId}`}
              className="rounded-2xl border border-dashed bg-card p-4 text-sm font-medium text-card-foreground transition-colors hover:bg-secondary md:flex-1"
            >
              {n.daysSince === null
                ? fillLine(nudgeNeverText, { name: n.name })
                : fillLine(nudgeText, { name: n.name, ago: agoLabel(n.daysSince) })}
            </Link>
          ))}
        </div>
      ) : null}
      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        {friends.length > 0 || !isGuest ? (
          <section aria-labelledby="friends-title" className="flex flex-col gap-3">
            <h2 id="friends-title" className="text-lg font-bold">
              Amigos{" "}
              <span className="text-base font-normal text-muted-foreground">
                ({friends.length})
              </span>
            </h2>
            <FriendsList friends={friends} canEdit={!isGuest} />
          </section>
        ) : null}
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
              open={crews.length === 0 && friends.length === 0}
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-semibold">
                <Plus className="size-5 text-primary" aria-hidden />
                Nueva cuadrilla
              </summary>
              <div className="pt-3">
                <CreateCrewForm friends={friends.map(toPickable)} />
              </div>
            </details>
          )}
        </section>
      </div>
    </>
  );
}
