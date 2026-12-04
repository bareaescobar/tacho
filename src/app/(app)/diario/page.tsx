import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Diario" };

export default async function DiaryPage() {
  return (
    <>
      <PageHeader title="Diario" description="Tus planes pasados, fotos y valoraciones." />
      <TachoSays pose="foto" className="py-10">
        {await sayLine("emptyDiary")}
      </TachoSays>
    </>
  );
}
