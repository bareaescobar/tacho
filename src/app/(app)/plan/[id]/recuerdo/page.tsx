import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { EditMemoryForm } from "@/components/diary/EditMemoryForm";
import { PageHeader } from "@/components/layout/PageHeader";
import { planPermissions } from "@/lib/plans/manage";
import { nameKey } from "@/lib/plans/names";
import type { PlanStatus } from "@/lib/plans/status";
import { getSession } from "@/server/auth";
import { getKnownPeople, getPastGuests, getPlanDetail } from "@/server/plans";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Editar recuerdo" };

/** Corregir un plan terminado (desde el diario): título, sitio y asistentes. */
export default async function EditMemoryPage({ params }: PageProps<"/plan/[id]/recuerdo">) {
  const { id } = await params;
  const [detail, { user }, known, past, tip] = await Promise.all([
    getPlanDetail(id),
    getSession(),
    getKnownPeople(),
    getPastGuests(),
    sayLine("tipMemory"),
  ]);
  if (!detail) redirect(`/plan/${id}`);
  const { plan, me, participants, places } = detail;
  const perms = planPermissions(
    me?.role ?? null,
    plan.created_by === user?.id,
    plan.status as PlanStatus,
  );
  if (!perms.canEditMemory) redirect(`/plan/${id}`);

  const official = places.find((p) => p.is_official) ?? null;
  const inPlan = new Set(participants.map((p) => p.userId).filter(Boolean));
  const namesInPlan = new Set(participants.map((p) => nameKey(p.name)));

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: `/plan/${id}`, label: "al plan" }}
        title="Editar recuerdo"
        description={`${plan.emoji ?? ""} ${plan.title}`.trim()}
        tacho={tip}
      />
      <div className="rounded-3xl border bg-card/60 p-4 md:p-6">
        <EditMemoryForm
          planId={plan.id}
          defaults={{
            title: plan.title,
            placeName: official?.name ?? "",
            placeAddress: official?.address ?? "",
          }}
          people={participants.map((p) => ({
            id: p.id,
            name: p.name,
            avatarUrl: p.avatarUrl,
            attended: p.rsvp === "going" || p.rsvp === "partial",
          }))}
          known={known.filter((k) => !inPlan.has(k.id))}
          pastGuests={past.filter((g) => !namesInPlan.has(nameKey(g.name)))}
        />
      </div>
    </div>
  );
}
