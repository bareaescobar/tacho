import { CalendarPlus, Crown, Phone, UserPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AddCrewPeople } from "@/components/crews/AddCrewPeople";
import { EditCrewForm } from "@/components/crews/CrewForm";
import { CrewInvite } from "@/components/crews/CrewInvite";
import { CrewMemberAction } from "@/components/crews/CrewMemberActions";
import { PageHeader } from "@/components/layout/PageHeader";
import { UserAvatar } from "@/components/profile/UserAvatar";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { friendsOutsideCrew, toPickable } from "@/lib/people/contacts";
import { getFriends } from "@/server/contacts";
import { getCrew } from "@/server/crews";
import { getSiteUrl } from "@/server/site";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Cuadrilla" };

export default async function CrewPage({
  params,
  searchParams,
}: PageProps<"/personas/cuadrilla/[id]">) {
  const [{ id }, { nueva }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [crew, friends] = await Promise.all([getCrew(id), getFriends()]);
  if (!crew) notFound();
  const outside = friendsOutsideCrew(
    friends,
    crew.members.map((m) => m.userId),
    crew.guests.map((g) => g.name),
  ).map(toPickable);
  const total = crew.members.length + crew.guests.length;
  const siteUrl = await getSiteUrl();
  const link = crew.inviteToken ? `${siteUrl}/c/${crew.inviteToken}` : null;
  const me = crew.members.find((m) => m.isMe);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title={`${crew.emoji ? `${crew.emoji} ` : ""}${crew.name}`}
        description={total === 1 ? "1 persona" : `${total} personas`}
        back={{ href: "/personas", label: "a Personas" }}
      />
      {nueva ? <TachoSays pose="celebra">{await sayLine("crewCreated")}</TachoSays> : null}

      <Button asChild size="lg" className="w-full md:w-auto md:self-start">
        <Link href={`/nuevo?cuadrilla=${crew.id}`}>
          <CalendarPlus aria-hidden />
          Nuevo plan con {crew.name}
        </Link>
      </Button>

      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <section aria-labelledby="members-title" className="flex flex-col gap-3">
          <h2 id="members-title" className="text-lg font-bold">
            Miembros
          </h2>
          <ul className="flex flex-col gap-2">
            {crew.members.map((m) => (
              <li
                key={m.userId}
                className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card p-2 pr-2 text-card-foreground"
              >
                <UserAvatar name={m.name} src={m.avatarUrl} />
                <span className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="truncate font-semibold">
                    {m.isMe ? `${m.name} (tú)` : m.name}
                  </span>
                  {m.role === "admin" ? (
                    <Crown className="size-4 shrink-0 text-primary" aria-label="admin" />
                  ) : null}
                </span>
                {crew.amAdmin && !m.isMe ? (
                  <CrewMemberAction
                    crewId={crew.id}
                    userId={m.userId}
                    name={m.name}
                    self={false}
                    crewName={crew.name}
                  />
                ) : null}
              </li>
            ))}
            {crew.guests.map((g) => (
              <li
                key={g.id}
                className="flex min-h-14 items-center gap-3 rounded-2xl border border-dashed bg-card p-2 pr-2 text-card-foreground"
              >
                <UserAvatar name={g.name} src={null} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-1.5 truncate font-semibold">
                    {g.name}
                    {g.phone ? <Phone className="size-3.5" aria-label="con teléfono" /> : null}
                  </span>
                  <span className="text-xs text-muted-foreground">Sin cuenta todavía</span>
                </span>
                {crew.amAdmin || g.addedByMe ? (
                  <CrewMemberAction
                    crewId={crew.id}
                    userId={null}
                    guestId={g.id}
                    name={g.name}
                    self={false}
                    crewName={crew.name}
                  />
                ) : null}
              </li>
            ))}
          </ul>
          <details
            className="rounded-2xl border bg-card p-4 text-card-foreground"
            open={total <= 1}
          >
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
              <UserPlus className="size-5 text-primary" aria-hidden />
              Añadir personas
            </summary>
            <div className="pt-3">
              <AddCrewPeople crewId={crew.id} friends={outside} />
            </div>
          </details>
          {me ? (
            <CrewMemberAction
              crewId={crew.id}
              userId={me.userId}
              name={me.name}
              self
              crewName={crew.name}
            />
          ) : null}
        </section>

        <div className="flex flex-col gap-6">
          {link ? (
            <section aria-labelledby="invite-title" className="flex flex-col gap-3">
              <h2 id="invite-title" className="text-lg font-bold">
                Invitar a la cuadrilla
              </h2>
              <p className="text-sm text-muted-foreground">
                Quien abra el enlace podrá unirse con su cuenta.
              </p>
              <CrewInvite crew={crew} link={link} />
            </section>
          ) : null}
          {crew.amAdmin ? (
            <details className="rounded-2xl border bg-card p-4 text-card-foreground">
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold">
                Editar cuadrilla
              </summary>
              <div className="pt-3">
                <EditCrewForm crewId={crew.id} name={crew.name} emoji={crew.emoji} />
              </div>
            </details>
          ) : null}
        </div>
      </div>
    </div>
  );
}
