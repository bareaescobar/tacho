import { PageHeader } from "@/components/layout/PageHeader";

import type { EditBody } from "./bodies";

/** Pantalla completa de edición (al entrar con el enlace directo). */
export function EditPage({ planId, content }: { planId: string; content: EditBody }) {
  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: `/plan/${planId}`, label: "al plan" }}
        tacho={content.tacho}
        title={content.title}
        description={content.description}
      />
      <div className="rounded-3xl border bg-card/60 p-4 md:p-6">{content.body}</div>
    </div>
  );
}
