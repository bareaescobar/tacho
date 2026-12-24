import { Sheet } from "@/components/layout/Sheet";
import { addToPlanBody } from "@/components/plan/sheets/bodies";

/** «Añadir al plan» en una hoja sobre la ficha. */
export default async function SheetPage({ params }: PageProps<"/plan/[id]/modulos">) {
  const { id } = await params;
  const content = await addToPlanBody(id);
  if (!content) return null;
  return (
    <Sheet title={content.title} description={content.description} tacho={content.tacho}>
      {content.body}
    </Sheet>
  );
}
