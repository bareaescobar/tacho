import Link from "next/link";
import { Plus } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { sayLine } from "@/server/voice";

export default async function HomePage() {
  const emptyText = await sayLine("emptyHome");

  return (
    <>
      <PageHeader title="Inicio" />
      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-labelledby="proximos" className="flex flex-col gap-4">
          <h2 id="proximos" className="text-lg font-bold">
            Próximos planes
          </h2>
          <Card className="bg-tiles py-10">
            <CardContent>
              <TachoSays
                pose="duerme"
                action={
                  <Button asChild size="lg">
                    <Link href="/nuevo">
                      <Plus className="size-5" aria-hidden />
                      Nuevo plan
                    </Link>
                  </Button>
                }
              >
                {emptyText}
              </TachoSays>
            </CardContent>
          </Card>
        </section>

        <aside aria-label="Pendientes" className="flex flex-col gap-4">
          <Card className="gap-3">
            <CardHeader>
              <CardTitle>Pendientes de responder</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">Nada pendiente.</CardContent>
          </Card>
          <Card className="gap-3">
            <CardHeader>
              <CardTitle>Votaciones abiertas</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">No hay votaciones.</CardContent>
          </Card>
        </aside>
      </div>
    </>
  );
}
