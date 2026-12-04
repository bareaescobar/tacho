import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Personas" };

export default async function PeoplePage() {
  return (
    <>
      <PageHeader title="Personas" description="Tus cuadrillas y la gente con la que más quedas." />
      <TachoSays pose="saluda" className="py-10">
        {await sayLine("emptyPeople")}
      </TachoSays>
    </>
  );
}
