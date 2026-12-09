import { CalendarPlus, Lock } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { ContactForm } from "@/components/people/ContactForm";
import { FriendActions } from "@/components/people/FriendActions";
import { GoalPicker } from "@/components/people/GoalPicker";
import { UserAvatar } from "@/components/profile/UserAvatar";
import { Button } from "@/components/ui/button";
import { formatPlanDate } from "@/lib/dates";
import { RATING_FACES } from "@/lib/diary";
import { getTemplate } from "@/lib/plans/templates";
import { getSession } from "@/server/auth";
import { getContactForUser, getFriends } from "@/server/contacts";
import { getPersonCard } from "@/server/people";

export const metadata: Metadata = { title: "Persona" };

/** Ficha privada de una persona (PLAN.md §6.13). Nunca se muestra a la otra persona. */
export default async function PersonPage({ params }: PageProps<"/personas/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [person, { user }, friends, contact] = await Promise.all([
    getPersonCard(id),
    getSession(),
    getFriends(),
    getContactForUser(id),
  ]);
  if (!person) notFound();
  const canEdit = !!user && !user.isAnonymous;
  const self = friends.find((f) => f.userId === id);
  const { stats } = person;
  const face = stats.avgRating
    ? RATING_FACES.find((f) => f.value === Math.round(stats.avgRating!))
    : null;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader title={person.name} back={{ href: "/personas", label: "a Personas" }} />
      <div className="flex items-center gap-4">
        <UserAvatar name={person.name} src={person.avatarUrl} size="lg" />
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Lock className="size-4" aria-hidden />
          Ficha privada: {person.name} no la ve.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <section aria-labelledby="juntos" className="flex flex-col gap-3">
          <h2 id="juntos" className="text-lg font-bold">
            Vuestros planes
          </h2>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border bg-card p-3">
              <dt className="text-xs text-muted-foreground">Este año</dt>
              <dd className="text-2xl font-extrabold">{stats.thisYear}</dd>
            </div>
            <div className="rounded-2xl border bg-card p-3">
              <dt className="text-xs text-muted-foreground">Mi media</dt>
              <dd className="text-2xl font-extrabold">
                {stats.avgRating ? (
                  <>
                    {face ? <span aria-hidden>{face.emoji} </span> : null}
                    {stats.avgRating.toLocaleString("es-ES")}
                  </>
                ) : (
                  "—"
                )}
              </dd>
            </div>
          </dl>
          <ul className="flex flex-col gap-2 text-sm">
            <li className="rounded-2xl border bg-card p-3">
              <span className="text-muted-foreground">Último plan: </span>
              {stats.last ? (
                <Link
                  href={`/plan/${stats.last.id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {stats.last.emoji ?? "✨"} {stats.last.title} ·{" "}
                  {formatPlanDate(stats.last.startsAt)}
                </Link>
              ) : (
                <span className="font-semibold">todavía ninguno</span>
              )}
            </li>
            {stats.next ? (
              <li className="rounded-2xl border bg-card p-3">
                <span className="text-muted-foreground">Próximo: </span>
                <Link
                  href={`/plan/${stats.next.id}`}
                  className="font-semibold underline-offset-4 hover:underline"
                >
                  {stats.next.emoji ?? "✨"} {stats.next.title} ·{" "}
                  {formatPlanDate(stats.next.startsAt)}
                </Link>
              </li>
            ) : null}
            {stats.types.length > 0 ? (
              <li className="rounded-2xl border bg-card p-3">
                <span className="text-muted-foreground">Lo que hacéis: </span>
                <span className="font-semibold">
                  {stats.types
                    .map((t) => {
                      const tpl = getTemplate(t.key);
                      return `${tpl.emoji} ${tpl.name} (${t.count})`;
                    })
                    .join(" · ")}
                </span>
              </li>
            ) : null}
          </ul>
        </section>

        <section aria-label="Frecuencia" className="flex flex-col gap-4">
          <div className="rounded-2xl border bg-card p-4">
            <GoalPicker personId={person.id} name={person.name} value={person.goalDays} />
          </div>
          <Button asChild size="lg">
            <Link href={`/nuevo?con=${person.id}`}>
              <CalendarPlus aria-hidden />
              Nuevo plan con {person.name}
            </Link>
          </Button>
        </section>

        {canEdit ? (
          <section aria-labelledby="contacto" className="flex flex-col gap-3">
            <h2 id="contacto" className="text-lg font-bold">
              Contacto
            </h2>
            <ContactForm
              contactId={contact?.id ?? null}
              userId={contact ? null : person.id}
              defaults={{ name: contact?.name ?? person.name, phone: contact?.phone ?? "" }}
              submitLabel={self ? "Guardar" : "Añadir a Amigos"}
            />
          </section>
        ) : null}
        {canEdit && self ? <FriendActions self={self} friends={friends} /> : null}
      </div>
    </div>
  );
}
