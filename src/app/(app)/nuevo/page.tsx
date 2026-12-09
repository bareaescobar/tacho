import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { CreateWizard } from "@/components/plan/create/CreateWizard";
import { QuickCreateForm } from "@/components/plan/create/QuickCreateForm";
import { parseDay } from "@/lib/calendar";
import { madridDateKey } from "@/lib/dates";
import { CREATE_MODE_COOKIE, toCreateMode } from "@/lib/preferences/cookies";
import { getMyCrews } from "@/server/crews";
import { getKnownPeople, getPastGuests } from "@/server/plans";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Nuevo plan" };

/**
 * Crear plan (PLAN.md §6.1). La primera vez, con Tacho; después, el último
 * modo usado. `?modo=rapido|tacho` lo cambia en el momento.
 */
export default async function NewPlanPage({ searchParams }: PageProps<"/nuevo">) {
  const { modo, cuadrilla, con, fecha } = await searchParams;
  const saved = toCreateMode((await cookies()).get(CREATE_MODE_COOKIE)?.value);
  const mode = modo === "rapido" ? "quick" : modo === "tacho" ? "wizard" : saved;

  const [known, myCrews, what, title, when, time, who, ready, pastGuests] = await Promise.all([
    getKnownPeople(),
    getMyCrews(),
    sayLine("wizardWhat"),
    sayLine("wizardTitle"),
    sayLine("wizardWhen"),
    sayLine("wizardTime"),
    sayLine("wizardWho"),
    sayLine("wizardReady"),
    getPastGuests(),
  ]);
  const today = madridDateKey(new Date());
  const asked = parseDay(fecha);
  const initialDate = asked && asked >= today ? asked : undefined;
  const crews = myCrews.map((c) => ({
    id: c.id,
    name: c.name,
    emoji: c.emoji,
    memberIds: c.members.filter((m) => !m.isMe).map((m) => m.userId),
  }));
  const initialCrewId = typeof cuadrilla === "string" ? cuadrilla : undefined;
  // "Nuevo plan con X" desde su ficha: solo si es alguien conocido.
  const initialMemberId =
    typeof con === "string" && known.some((k) => k.id === con) ? con : undefined;

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: "/", label: "a Planes" }}
        title="Nuevo plan"
        action={
          <Link
            href={`/nuevo?modo=${mode === "quick" ? "tacho" : "rapido"}${initialCrewId ? `&cuadrilla=${initialCrewId}` : ""}${initialMemberId ? `&con=${initialMemberId}` : ""}`}
            className="flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            {mode === "quick" ? "Crear con Tacho" : "Modo rápido"}
          </Link>
        }
      />
      <div className="rounded-3xl border bg-card/60 p-4 md:p-6">
        {mode === "quick" ? (
          <QuickCreateForm
            known={known}
            today={today}
            crews={crews}
            initialCrewId={initialCrewId}
            initialMemberId={initialMemberId}
            initialDate={initialDate}
            pastGuests={pastGuests}
          />
        ) : (
          <CreateWizard
            known={known}
            today={today}
            crews={crews}
            initialCrewId={initialCrewId}
            initialMemberId={initialMemberId}
            initialDate={initialDate}
            pastGuests={pastGuests}
            lines={{ what, title, when, time, who, ready }}
          />
        )}
      </div>
    </div>
  );
}
