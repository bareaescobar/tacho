import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { editPlanBody } from "@/components/plan/sheets/bodies";
import { EditPage } from "@/components/plan/sheets/EditPage";

export const metadata: Metadata = { title: "Editar plan" };

export default async function Page({ params }: PageProps<"/plan/[id]/editar">) {
  const { id } = await params;
  const content = await editPlanBody(id);
  if (!content) redirect(`/plan/${id}`);
  return <EditPage planId={id} content={content} />;
}
