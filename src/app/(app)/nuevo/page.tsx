import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { CreateWizard } from "@/components/plan/create/CreateWizard";
import { QuickCreateForm } from "@/components/plan/create/QuickCreateForm";
import { madridDateKey } from "@/lib/dates";
import { CREATE_MODE_COOKIE, toCreateMode } from "@/lib/preferences/cookies";
import { getKnownPeople } from "@/server/plans";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Nuevo plan" };

/**
 * Crear plan (PLAN.md §6.1). La primera vez, con Tacho; después, el último
 * modo usado. `?modo=rapido|tacho` lo cambia en el momento.
 */
export default async function NewPlanPage({ searchParams }: PageProps<"/nuevo">) {
  const { modo } = await searchParams;
  const saved = toCreateMode((await cookies()).get(CREATE_MODE_COOKIE)?.value);
  const mode = modo === "rapido" ? "quick" : modo === "tacho" ? "wizard" : saved;

  const [known, what, title, when, time, who, ready] = await Promise.all([
    getKnownPeople(),
    sayLine("wizardWhat"),
    sayLine("wizardTitle"),
    sayLine("wizardWhen"),
    sayLine("wizardTime"),
    sayLine("wizardWho"),
    sayLine("wizardReady"),
  ]);
  const today = madridDateKey(new Date());

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        title="Nuevo plan"
        action={
          <Link
            href={mode === "quick" ? "/nuevo?modo=tacho" : "/nuevo?modo=rapido"}
            className="flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {mode === "quick" ? "Crear con Tacho" : "Modo rápido"}
          </Link>
        }
      />
      <div className="rounded-3xl border bg-card/60 p-4 md:p-6">
        {mode === "quick" ? (
          <QuickCreateForm known={known} today={today} />
        ) : (
          <CreateWizard
            known={known}
            today={today}
            lines={{ what, title, when, time, who, ready }}
          />
        )}
      </div>
    </div>
  );
}
