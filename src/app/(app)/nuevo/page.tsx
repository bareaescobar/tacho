import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Nuevo plan" };

/** Crear plan llega en H2 (PLAN.md §6.1). */
export default async function NewPlanPage() {
  return (
    <>
      <PageHeader title="Nuevo plan" />
      <TachoSays pose="piensa" className="py-10">
        {await sayLine("comingSoon")}
      </TachoSays>
    </>
  );
}
