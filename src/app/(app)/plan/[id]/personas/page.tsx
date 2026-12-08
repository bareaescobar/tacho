import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { sayLine } from "@/server/voice";
import { PageHeader } from "@/components/layout/PageHeader";
import { AddPeopleForm } from "@/components/plan/AddPeopleForm";
import { acceptsResponses, type PlanStatus } from "@/lib/plans/status";
import { nameKey } from "@/lib/plans/names";
import { getKnownPeople, getPastGuests, getPlanDetail } from "@/server/plans";

export const metadata: Metadata = { title: "Añadir personas" };

export default async function AddPeoplePage({ params }: PageProps<"/plan/[id]/personas">) {
  const { id } = await params;
  const [detail, known, past] = await Promise.all([
    getPlanDetail(id),
    getKnownPeople(),
    getPastGuests(),
  ]);
  if (
    !detail ||
    detail.me?.role === "guest" ||
    !detail.me ||
    !acceptsResponses(detail.plan.status as PlanStatus)
  ) {
    redirect(`/plan/${id}`);
  }
  const inPlan = new Set(detail.participants.map((p) => p.userId).filter(Boolean));
  const namesInPlan = new Set(detail.participants.map((p) => nameKey(p.name)));

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: `/plan/${id}`, label: "al plan" }}
        tacho={await sayLine("tipAddPeople")}
        title="Añadir personas"
        description={`${detail.plan.emoji ?? ""} ${detail.plan.title}`.trim()}
      />
      <div className="rounded-3xl border bg-card/60 p-4 md:p-6">
        <AddPeopleForm
          planId={id}
          known={known.filter((k) => !inPlan.has(k.id))}
          pastGuests={past.filter((g) => !namesInPlan.has(nameKey(g.name)))}
        />
      </div>
    </div>
  );
}
