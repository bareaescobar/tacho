import { Sheet } from "@/components/layout/Sheet";
import { addPeopleBody } from "@/components/plan/sheets/bodies";

/** "Añadir personas" en una hoja sobre la ficha del plan. */
export default async function SheetPage({ params }: PageProps<"/plan/[id]/personas">) {
  const { id } = await params;
  const content = await addPeopleBody(id);
  if (!content) return null;
  return (
    <Sheet title={content.title} description={content.description} tacho={content.tacho}>
      {content.body}
    </Sheet>
  );
}
