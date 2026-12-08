import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { sayLine } from "@/server/voice";
import { PageHeader } from "@/components/layout/PageHeader";
import { ModuleToggle } from "@/components/plan/ModuleToggle";
import { acceptsResponses, type PlanStatus } from "@/lib/plans/status";
import { MODULES } from "@/modules/registry";
import { getPlanModules } from "@/server/modules";
import { getPlanDetail } from "@/server/plans";

export const metadata: Metadata = { title: "Añadir al plan" };

/** Catálogo de módulos (PLAN.md §5: "+ Añadir al plan"). */
export default async function ModulesPage({ params }: PageProps<"/plan/[id]/modulos">) {
  const { id } = await params;
  const [detail, installed] = await Promise.all([getPlanDetail(id), getPlanModules(id)]);
  if (
    !detail?.me ||
    detail.me.role === "guest" ||
    !acceptsResponses(detail.plan.status as PlanStatus)
  ) {
    redirect(`/plan/${id}`);
  }

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: `/plan/${id}`, label: "al plan" }}
        tacho={await sayLine("tipModules")}
        title="Añadir al plan"
        description={`${detail.plan.emoji ?? ""} ${detail.plan.title}`.trim()}
      />
      <ul className="flex flex-col gap-3">
        {MODULES.map((m) => {
          const Icon = m.icon;
          return (
            <li
              key={m.key}
              className="flex items-center gap-3 rounded-2xl border bg-card p-4 text-card-foreground"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="size-6" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-bold">{m.name}</h2>
                <p className="text-sm text-muted-foreground">{m.description}</p>
              </div>
              <ModuleToggle
                planId={id}
                moduleKey={m.key}
                name={m.name}
                installed={installed.includes(m.key)}
              />
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-sm text-muted-foreground">Pronto habrá más: amigo invisible…</p>
    </div>
  );
}
