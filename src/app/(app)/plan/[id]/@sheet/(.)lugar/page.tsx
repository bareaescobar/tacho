import { Sheet } from "@/components/layout/Sheet";
import { addPlaceBody } from "@/components/plan/sheets/bodies";

/** "Añadir lugar" en una hoja sobre la ficha del plan. */
export default async function SheetPage({ params }: PageProps<"/plan/[id]/lugar">) {
  const { id } = await params;
  const content = await addPlaceBody(id);
  if (!content) return null;
  return (
    <Sheet title={content.title} description={content.description} tacho={content.tacho}>
      {content.body}
    </Sheet>
  );
}
