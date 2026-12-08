import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CravingCard } from "@/components/cravings/CravingCard";
import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { isCravingActive } from "@/lib/cravings";
import { toCravingCard } from "@/server/craving-view";
import { getCravings } from "@/server/cravings";
import { getSiteUrl } from "@/server/site";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Me apetece…" };

export default async function CravingDetailPage({ params, searchParams }: PageProps<"/me-apetece/[id]">) {
  const [{ id }, { nuevo }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [craving] = await getCravings({ id });
  if (!craving) notFound();
  const now = new Date();
  const active = isCravingActive({ expiresAt: craving.expiresAt }, now);
  const card = toCravingCard(craving, await getSiteUrl(), now);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <PageHeader
        title="Me apetece…"
        action={
          <Link
            href="/"
            className="flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Inicio
          </Link>
        }
      />
      {craving.planId ? (
        <TachoSays pose="celebra">{await sayLine("cravingBecamePlan")}</TachoSays>
      ) : nuevo ? (
        <TachoSays pose="contento">
          ¡Lanzado! Mándalo al grupo de la cuadrilla y a ver quién se apunta.
        </TachoSays>
      ) : null}
      {active || craving.planId ? (
        <CravingCard craving={card} highlight />
      ) : (
        <TachoSays pose="duerme">Esto ya ha caducado. ¡Otra vez será!</TachoSays>
      )}
    </div>
  );
}
