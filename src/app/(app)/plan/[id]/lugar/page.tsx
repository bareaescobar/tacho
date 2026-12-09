import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { addPlaceBody } from "@/components/plan/sheets/bodies";
import { EditPage } from "@/components/plan/sheets/EditPage";

export const metadata: Metadata = { title: "Añadir lugar" };

export default async function Page({ params }: PageProps<"/plan/[id]/lugar">) {
  const { id } = await params;
  const content = await addPlaceBody(id);
  if (!content) redirect(`/plan/${id}`);
  return <EditPage planId={id} content={content} />;
}
