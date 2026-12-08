import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { sayLine } from "@/server/voice";
import { PageHeader } from "@/components/layout/PageHeader";
import { AddPlaceForm } from "@/components/plan/AddPlaceForm";
import { acceptsResponses, type PlanStatus } from "@/lib/plans/status";
import { getPlanDetail } from "@/server/plans";

export const metadata: Metadata = { title: "Añadir lugar" };

export default async function AddPlacePage({ params }: PageProps<"/plan/[id]/lugar">) {
  const { id } = await params;
  const detail = await getPlanDetail(id);
  if (!detail || !detail.me || !acceptsResponses(detail.plan.status as PlanStatus)) {
    redirect(`/plan/${id}`);
  }
  const isOrganizer = detail.me.role !== "guest";

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: `/plan/${id}`, label: "al plan" }}
        tacho={await sayLine("tipAddPlace")}
        title={isOrganizer ? "Añadir lugar" : "Proponer sitio"}
        description={`${detail.plan.emoji ?? ""} ${detail.plan.title}`.trim()}
      />
      <div className="rounded-3xl border bg-card/60 p-4 md:p-6">
        <AddPlaceForm
          planId={id}
          isOrganizer={isOrganizer}
          hasOfficial={detail.places.some((p) => p.is_official)}
        />
      </div>
    </div>
  );
}
