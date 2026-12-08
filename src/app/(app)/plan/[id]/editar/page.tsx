import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { sayLine } from "@/server/voice";
import { PageHeader } from "@/components/layout/PageHeader";
import { EditPlanForm } from "@/components/plan/EditPlanForm";
import { madridDateKey } from "@/lib/dates";
import { planPermissions, whenFieldsFromPlan } from "@/lib/plans/manage";
import type { PlanStatus } from "@/lib/plans/status";
import { getSession } from "@/server/auth";
import { getPlanDetail } from "@/server/plans";

export const metadata: Metadata = { title: "Editar plan" };

export default async function EditPlanPage({ params }: PageProps<"/plan/[id]/editar">) {
  const { id } = await params;
  const [detail, { user }] = await Promise.all([getPlanDetail(id), getSession()]);
  if (!detail) redirect(`/plan/${id}`);
  const { plan, me } = detail;
  const perms = planPermissions(
    me?.role ?? null,
    plan.created_by === user?.id,
    plan.status as PlanStatus,
  );
  if (!perms.canEdit) redirect(`/plan/${id}`);

  const today = madridDateKey(new Date());
  const fields = whenFieldsFromPlan(plan);
  // Una fecha ya pasada no se puede volver a elegir con min=hoy: se permite desde ella.
  const min = fields.date && fields.date < today ? fields.date : today;

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: `/plan/${plan.id}`, label: "al plan" }}
        tacho={await sayLine("tipEditPlan")}
        title="Editar plan"
        description={`${plan.emoji ?? ""} ${plan.title}`.trim()}
      />
      <div className="rounded-3xl border bg-card/60 p-4 md:p-6">
        <EditPlanForm planId={plan.id} today={min} defaults={{ title: plan.title, ...fields }} />
      </div>
    </div>
  );
}
