import "server-only";

import type { ReactNode } from "react";

import { AddPeopleForm } from "@/components/plan/AddPeopleForm";
import { AddPlaceForm } from "@/components/plan/AddPlaceForm";
import { EditPlanForm } from "@/components/plan/EditPlanForm";
import { madridDateKey } from "@/lib/dates";
import { planPermissions, whenFieldsFromPlan } from "@/lib/plans/manage";
import { nameKey } from "@/lib/plans/names";
import { acceptsResponses, type PlanStatus } from "@/lib/plans/status";
import { getSession } from "@/server/auth";
import { getKnownPeople, getPastGuests, getPlanDetail } from "@/server/plans";
import { sayLine } from "@/server/voice";

/** Lo que enseña una pantalla de edición, en página completa o en hoja. */
export type EditBody = {
  title: string;
  description: string;
  tacho: string;
  body: ReactNode;
};

const planLabel = (plan: { emoji: string | null; title: string }) =>
  `${plan.emoji ?? ""} ${plan.title}`.trim();

/** Editar el plan (qué y cuándo). null si no puedo editarlo. */
export async function editPlanBody(id: string): Promise<EditBody | null> {
  const [detail, { user }] = await Promise.all([getPlanDetail(id), getSession()]);
  if (!detail) return null;
  const { plan, me } = detail;
  const perms = planPermissions(
    me?.role ?? null,
    plan.created_by === user?.id,
    plan.status as PlanStatus,
  );
  if (!perms.canEdit) return null;
  const today = madridDateKey(new Date());
  const fields = whenFieldsFromPlan(plan);
  // Una fecha ya pasada no se puede volver a elegir con min=hoy: se permite desde ella.
  const min = fields.date && fields.date < today ? fields.date : today;
  return {
    title: "Editar plan",
    description: planLabel(plan),
    tacho: await sayLine("tipEditPlan"),
    body: <EditPlanForm planId={plan.id} today={min} defaults={{ title: plan.title, ...fields }} />,
  };
}

/** Añadir lugar (o proponer sitio, si no organizo). */
export async function addPlaceBody(id: string): Promise<EditBody | null> {
  const detail = await getPlanDetail(id);
  if (!detail || !detail.me || !acceptsResponses(detail.plan.status as PlanStatus)) return null;
  const isOrganizer = detail.me.role !== "guest";
  return {
    title: isOrganizer ? "Añadir lugar" : "Proponer sitio",
    description: planLabel(detail.plan),
    tacho: await sayLine("tipAddPlace"),
    body: (
      <AddPlaceForm
        planId={id}
        isOrganizer={isOrganizer}
        hasOfficial={detail.places.some((p) => p.is_official)}
      />
    ),
  };
}

/** Añadir personas (solo quien organiza). */
export async function addPeopleBody(id: string): Promise<EditBody | null> {
  const [detail, known, past] = await Promise.all([
    getPlanDetail(id),
    getKnownPeople(),
    getPastGuests(),
  ]);
  if (
    !detail ||
    !detail.me ||
    detail.me.role === "guest" ||
    !acceptsResponses(detail.plan.status as PlanStatus)
  ) {
    return null;
  }
  const inPlan = new Set(detail.participants.map((p) => p.userId).filter(Boolean));
  const namesInPlan = new Set(detail.participants.map((p) => nameKey(p.name)));
  return {
    title: "Añadir personas",
    description: planLabel(detail.plan),
    tacho: await sayLine("tipAddPeople"),
    body: (
      <AddPeopleForm
        planId={id}
        known={known.filter((k) => !inPlan.has(k.id))}
        pastGuests={past.filter((g) => !namesInPlan.has(nameKey(g.name)))}
      />
    ),
  };
}
