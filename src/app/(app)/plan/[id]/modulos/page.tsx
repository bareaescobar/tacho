import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { addToPlanBody } from "@/components/plan/sheets/bodies";
import { EditPage } from "@/components/plan/sheets/EditPage";

export const metadata: Metadata = { title: "Añadir al plan" };

/** Catálogo de «Añadir al plan» (PLAN.md §5) en página completa. */
export default async function Page({ params }: PageProps<"/plan/[id]/modulos">) {
  const { id } = await params;
  const content = await addToPlanBody(id);
  if (!content) redirect(`/plan/${id}`);
  return <EditPage planId={id} content={content} />;
}
