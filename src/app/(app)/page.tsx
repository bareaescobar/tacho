import Link from "next/link";
import { Plus } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { PlanCard } from "@/components/plan/PlanCard";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getHomePlans } from "@/server/plans";
import { sayLine } from "@/server/voice";

export default async function HomePage() {
  const [{ upcoming, pending }, emptyText, noPending] = await Promise.all([
    getHomePlans(),
    sayLine("emptyHome"),
    sayLine("emptyPending"),
  ]);

  return (
    <>
      <PageHeader
        title="Inicio"
        action={
          upcoming.length > 0 ? (
            <Button asChild className="hidden md:inline-flex">
              <Link href="/nuevo">
                <Plus aria-hidden />
                Nuevo plan
              </Link>
            </Button>
          ) : null
        }
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_18rem]">
        <section aria-labelledby="proximos" className="order-2 flex flex-col gap-3 md:order-1">
          <h2 id="proximos" className="text-lg font-bold">
            Próximos planes
          </h2>
          {upcoming.length === 0 ? (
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
          ) : (
            <ul className="flex flex-col gap-3">
              {upcoming.map((s) => (
                <li key={s.plan.id}>
                  <PlanCard summary={s} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside aria-label="Pendientes" className="order-1 flex flex-col gap-4 md:order-2">
          {pending.length > 0 ? (
            <section aria-labelledby="pendientes" className="flex flex-col gap-3">
              <h2 id="pendientes" className="text-lg font-bold">
                Pendientes de responder
              </h2>
              <ul className="flex flex-col gap-3">
                {pending.map((s) => (
                  <li key={s.plan.id}>
                    <PlanCard summary={s} highlight />
                  </li>
                ))}
              </ul>
            </section>
          ) : (
            <Card className="hidden gap-3 md:flex">
              <CardHeader>
                <CardTitle>Pendientes de responder</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-muted-foreground">{noPending}</CardContent>
            </Card>
          )}
        </aside>
      </div>
    </>
  );
}
