import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CravingCard } from "@/components/cravings/CravingCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { isCravingActive } from "@/lib/cravings";
import { cravingMessage, whatsappLink } from "@/lib/whatsapp/messages";
import { getMyContacts } from "@/server/contacts";
import { toCravingCard } from "@/server/craving-view";
import { getCravings, openCraving } from "@/server/cravings";
import { getSiteUrl } from "@/server/site";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Me apetece…" };

export default async function CravingDetailPage({
  params,
  searchParams,
}: PageProps<"/me-apetece/[id]">) {
  const [{ id }, { nuevo, avisar }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  // Abrir el enlace basta para verlo y apuntarse (aunque no seas de la cuadrilla).
  await openCraving(id);
  const [craving] = await getCravings({ id });
  if (!craving) notFound();
  const now = new Date();
  const active = isCravingActive({ expiresAt: craving.expiresAt }, now);
  const siteUrl = await getSiteUrl();
  const card = toCravingCard(craving, siteUrl, now);
  const notifyIds = typeof avisar === "string" ? avisar.split(",").slice(0, 30) : [];
  const toNotify =
    craving.mine && active && notifyIds.length
      ? (await getMyContacts()).filter((c) => notifyIds.includes(c.id))
      : [];
  const message = cravingMessage(card.text, `${siteUrl}/me-apetece/${craving.id}`);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <PageHeader title="Me apetece…" back={{ href: "/", label: "a Planes" }} />
      {craving.planId ? (
        <TachoSays pose="celebra">{await sayLine("cravingBecamePlan")}</TachoSays>
      ) : nuevo ? (
        <TachoSays pose="contento">{await sayLine("cravingLaunched")}</TachoSays>
      ) : null}
      {active || craving.planId ? (
        <CravingCard craving={card} highlight />
      ) : (
        <TachoSays pose="duerme">Esto ya ha caducado. ¡Otra vez será!</TachoSays>
      )}
      {toNotify.length ? (
        <section aria-labelledby="avisar" className="flex flex-col gap-3">
          <h2 id="avisar" className="text-lg font-bold">
            Avisar por WhatsApp
          </h2>
          <ul className="flex flex-col gap-2">
            {toNotify.map((c) => (
              <li
                key={c.id}
                className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card p-2 pl-3 text-card-foreground"
              >
                <span className="min-w-0 flex-1 truncate font-semibold">{c.name}</span>
                {c.phone ? (
                  <Button asChild size="sm">
                    <a
                      href={whatsappLink(message, c.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Avisar a ${c.name} por WhatsApp`}
                    >
                      <MessageCircle aria-hidden />
                      Avisar
                    </a>
                  </Button>
                ) : (
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/personas/contacto/${c.id}`}>Añadir teléfono</Link>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
