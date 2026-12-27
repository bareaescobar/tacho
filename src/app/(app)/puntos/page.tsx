import type { Metadata } from "next";
import { z } from "zod";

import { FamilyPoints } from "@/components/family-points/FamilyPoints";
import { PageHeader } from "@/components/layout/PageHeader";
import { fpCost } from "@/lib/family-points";
import { requireOnboardedProfile } from "@/server/auth";
import { getFamilyPoints } from "@/server/family-points";
import { getPlanDetail } from "@/server/plans";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Family points" };

/** Family points (H20): privados, solo los ves tú. */
export default async function FamilyPointsPage({ searchParams }: PageProps<"/puntos">) {
  await requireOnboardedProfile();
  const { plan } = await searchParams;
  const planId = typeof plan === "string" && z.uuid().safeParse(plan).success ? plan : null;
  const [{ entries }, intro, detail] = await Promise.all([
    getFamilyPoints(),
    sayLine("fpIntro"),
    planId ? getPlanDetail(planId) : Promise.resolve(null),
  ]);
  const prefill = detail
    ? {
        planId: detail.plan.id,
        reason: `${detail.plan.emoji ?? "✨"} ${detail.plan.title}`.slice(0, 120),
        amount: fpCost(detail.plan.template_key),
      }
    : null;
  return (
    <>
      <PageHeader
        title="Family points"
        back={{ href: "/perfil", label: "Volver a Perfil" }}
        tacho={intro}
      />
      <FamilyPoints entries={entries} prefill={prefill} key={planId ?? "none"} />
      <p className="mt-6 text-xs text-muted-foreground md:max-w-2xl">
        Solo los ves tú. Sin juicio: es una ayuda para negociar, no un marcador.
      </p>
    </>
  );
}
