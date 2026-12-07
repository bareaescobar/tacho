import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Attendance } from "@/components/plan/Attendance";
import { PlanHistory } from "@/components/plan/PlanHistory";
import { PlanOrganizerActions } from "@/components/plan/PlanOrganizerActions";
import { PlanStatusBadge } from "@/components/plan/PlanStatusBadge";
import { RsvpPanel } from "@/components/plan/RsvpPanel";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatPlanDate } from "@/lib/dates";
import { planPermissions } from "@/lib/plans/manage";
import { acceptsResponses, attendanceSummary, type PlanStatus } from "@/lib/plans/status";
import { getSession } from "@/server/auth";
import { getPlanDetail } from "@/server/plans";
import { sayLine } from "@/server/voice";

export async function generateMetadata({ params }: PageProps<"/plan/[id]">): Promise<Metadata> {
  const { id } = await params;
  const detail = await getPlanDetail(id);
  return { title: detail ? `${detail.plan.emoji ?? ""} ${detail.plan.title}`.trim() : "Plan" };
}

export default async function PlanPage({ params, searchParams }: PageProps<"/plan/[id]">) {
  const { id } = await params;
  const { nuevo } = await searchParams;
  const detail = await getPlanDetail(id);

  if (!detail) {
    return (
      <div className="flex flex-col items-center py-16">
        <TachoSays
          pose="piensa"
          action={
            <Button asChild size="lg">
              <Link href="/">Ir al inicio</Link>
            </Button>
          }
        >
          {await sayLine("planNotFound")}
        </TachoSays>
      </div>
    );
  }

  const { plan, participants, me, events } = detail;
  const [created, going, maybe, notGoing, cancelledLine, { user }] = await Promise.all([
    sayLine("planCreated"),
    sayLine("rsvpGoing"),
    sayLine("rsvpMaybe"),
    sayLine("rsvpNotGoing"),
    sayLine("planCancelledBanner"),
    getSession(),
  ]);
  const status = plan.status as PlanStatus;
  const open = acceptsResponses(status);
  const permissions = planPermissions(me?.role ?? null, plan.created_by === user?.id, status);

  return (
    <div className="flex flex-col gap-6 pt-4 md:pt-8">
      {status === "cancelled" ? (
        <TachoSays
          pose="triste"
          size="md"
          layout="inline"
          className="rounded-3xl border border-destructive/40 bg-card p-4"
        >
          {cancelledLine}
        </TachoSays>
      ) : nuevo ? (
        <TachoSays pose="celebra" size="md" layout="inline" className="rounded-3xl bg-tiles p-4">
          {created}
        </TachoSays>
      ) : null}

      <header className="flex items-start gap-4">
        <span
          className="flex size-16 shrink-0 items-center justify-center rounded-3xl bg-secondary text-4xl md:size-20 md:text-5xl"
          aria-hidden
        >
          {plan.emoji ?? "✨"}
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-balance md:text-3xl">
            {plan.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <PlanStatusBadge status={plan.status} />
            <span className="flex items-center gap-1.5 text-base font-semibold">
              <CalendarDays className="size-5 text-primary" aria-hidden />
              {formatPlanDate(plan.starts_at, { allDay: plan.all_day })}
            </span>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          {me && open ? (
            <Card>
              <CardHeader>
                <CardTitle>¿Vas?</CardTitle>
              </CardHeader>
              <CardContent>
                <RsvpPanel
                  planId={plan.id}
                  rsvp={me.rsvp}
                  note={me.rsvpNote}
                  lines={{ going, maybe, notGoing }}
                />
              </CardContent>
            </Card>
          ) : null}

          <Card>
            <CardHeader>
              <CardTitle>Asistencia</CardTitle>
              <p className="text-sm text-muted-foreground">{attendanceSummary(participants)}</p>
            </CardHeader>
            <CardContent>
              <Attendance participants={participants} />
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6" aria-label="Más del plan">
          <PlanHistory events={events} />
          <PlanOrganizerActions planId={plan.id} title={plan.title} permissions={permissions} />
        </aside>
      </div>
    </div>
  );
}
