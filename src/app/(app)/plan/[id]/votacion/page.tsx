import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PageHeader } from "@/components/layout/PageHeader";
import { CreatePollForm } from "@/components/poll/CreatePollForm";
import { format } from "date-fns";

import { inMadrid } from "@/lib/dates";
import { POLL_KINDS, type PollKind } from "@/lib/polls";
import { acceptsResponses, type PlanStatus } from "@/lib/plans/status";
import { getPlanDetail } from "@/server/plans";
import { getPlanPolls } from "@/server/polls";

export const metadata: Metadata = { title: "Nueva votación" };

const KIND_PARAM: Record<string, PollKind> = { fecha: "date", sitio: "place", otra: "generic" };

export default async function NewPollPage({
  params,
  searchParams,
}: PageProps<"/plan/[id]/votacion">) {
  const { id } = await params;
  const { tipo } = await searchParams;
  const [detail, polls] = await Promise.all([getPlanDetail(id), getPlanPolls(id)]);
  if (
    !detail ||
    !detail.me ||
    detail.me.role === "guest" ||
    !acceptsResponses(detail.plan.status as PlanStatus)
  ) {
    redirect(`/plan/${id}`);
  }
  const kind = (typeof tipo === "string" && KIND_PARAM[tipo]) || "date";
  const openKinds = POLL_KINDS.filter(
    (k) => k !== "generic" && polls.some((p) => !p.isClosed && p.kind === k),
  );
  const start = detail.plan.starts_at;
  const defaultTime = start && !detail.plan.all_day ? format(inMadrid(start), "HH:mm") : "";

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: `/plan/${id}`, label: "al plan" }}
        title="Nueva votación"
        description={`${detail.plan.emoji ?? ""} ${detail.plan.title}`.trim()}
      />
      <div className="rounded-3xl border bg-card/60 p-4 md:p-6">
        <CreatePollForm
          planId={id}
          initialKind={kind}
          places={detail.places.map((p) => ({ id: p.id, name: p.name, address: p.address }))}
          openKinds={openKinds}
          defaultTime={defaultTime}
        />
      </div>
    </div>
  );
}
