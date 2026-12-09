import { Sheet } from "@/components/layout/Sheet";
import { editPlanBody } from "@/components/plan/sheets/bodies";

/** "Editar plan" en una hoja sobre la ficha del plan. */
export default async function SheetPage({ params }: PageProps<"/plan/[id]/editar">) {
  const { id } = await params;
  const content = await editPlanBody(id);
  if (!content) return null;
  return (
    <Sheet title={content.title} description={content.description} tacho={content.tacho}>
      {content.body}
    </Sheet>
  );
}
