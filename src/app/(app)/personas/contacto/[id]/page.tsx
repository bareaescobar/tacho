import { CalendarPlus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { ContactForm } from "@/components/people/ContactForm";
import { FriendActions } from "@/components/people/FriendActions";
import { formatPlanDate } from "@/lib/dates";
import { getSession } from "@/server/auth";
import { getContactPlans, getFriends } from "@/server/contacts";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Amigo" };

/** Ficha de un amigo sin cuenta: nombre, WhatsApp, fusionar y quitar. */
export default async function ContactPage({ params }: PageProps<"/personas/contacto/[id]">) {
  const { id } = await params;
  const { user } = await getSession();
  if (!user || user.isAnonymous) redirect("/personas");
  const back = { href: "/personas", label: "a Personas" };

  if (id === "nuevo") {
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <PageHeader title="Añadir amigo" back={back} tacho={await sayLine("tipFriends")} />
        <ContactForm contactId={null} userId={null} defaults={{ name: "", phone: "" }} />
      </div>
    );
  }

  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const friends = await getFriends();
  const self = friends.find((f) => f.contactId === id);
  if (!self) notFound();
  if (self.userId) redirect(self.href);
  const plans = await getContactPlans(id);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <PageHeader title={self.name} back={back} />
      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-4">
          <ContactForm
            contactId={id}
            userId={null}
            defaults={{ name: self.name, phone: self.phone ?? "" }}
          />
          <section aria-labelledby="contact-plans" className="flex flex-col gap-2">
            <h2 id="contact-plans" className="font-bold">
              Planes con {self.name}
            </h2>
            {plans.length > 0 ? (
              <ul className="flex flex-col gap-2 text-sm">
                {plans.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/plan/${p.id}`}
                      className="flex min-h-11 items-center gap-2 rounded-2xl border bg-card px-3 py-2 hover:bg-secondary"
                    >
                      <span aria-hidden>{p.emoji ?? "✨"}</span>
                      <span className="flex-1 truncate font-semibold">{p.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {formatPlanDate(p.startsAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Aún no está en ningún plan tuyo.</p>
            )}
          </section>
        </div>
        <div className="flex flex-col gap-4">
          <FriendActions self={self} friends={friends} />
          <p className="text-sm text-muted-foreground">
            Para invitarle, crea un plan y búscale en «Quién».
          </p>
          <Link
            href="/nuevo"
            className="inline-flex min-h-11 items-center gap-2 self-start font-semibold text-primary underline-offset-4 hover:underline"
          >
            <CalendarPlus className="size-4" aria-hidden />
            Nuevo plan
          </Link>
        </div>
      </div>
    </div>
  );
}
