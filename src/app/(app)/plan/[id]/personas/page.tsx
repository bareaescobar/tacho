import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { addPeopleBody } from "@/components/plan/sheets/bodies";
import { EditPage } from "@/components/plan/sheets/EditPage";

export const metadata: Metadata = { title: "Añadir personas" };

export default async function Page({ params }: PageProps<"/plan/[id]/personas">) {
  const { id } = await params;
  const content = await addPeopleBody(id);
  if (!content) redirect(`/plan/${id}`);
  return <EditPage planId={id} content={content} />;
}
