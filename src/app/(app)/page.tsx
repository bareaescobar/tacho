import Link from "next/link";
import { Plus, Sparkles } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { PlanCard } from "@/components/plan/PlanCard";
import { PushNudge } from "@/components/push/PushNudge";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CravingCard } from "@/components/cravings/CravingCard";
import { toCravingCard } from "@/server/craving-view";
import { getCravings } from "@/server/cravings";
import { getMyCrews } from "@/server/crews";
import { getHomePlans } from "@/server/plans";
import { getSiteUrl } from "@/server/site";
import { sayLine } from "@/server/voice";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const { eliminado } = await searchParams;
  const [
    { upcoming, pending },
    emptyText,
    noPending,
    deletedLine,
    nudgeLine,
    cravings,
    crews,
    siteUrl,
  ] = await Promise.all([
    getHomePlans(),
    sayLine("emptyHome"),
    sayLine("emptyPending"),
    sayLine("planDeleted"),
    sayLine("pushNudge"),
    getCravings(),
    getMyCrews(),
    getSiteUrl(),
  ]);
  const now = new Date();
  // Los que ya son plan aparecen en "Próximos planes".
  const liveCravings = cravings.filter((c) => !c.planId).map((c) => toCravingCard(c, siteUrl, now));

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
      {eliminado ? (
        <p role="status" className="mb-4 rounded-2xl border bg-card px-4 py-3 text-sm font-medium">
          {deletedLine}
        </p>
      ) : null}
      {upcoming.length > 0 ? (
        <div className="mb-4">
          <PushNudge line={nudgeLine} />
        </div>
      ) : null}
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
          {crews.length > 0 ? (
            <section aria-labelledby="me-apetece" className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 id="me-apetece" className="text-lg font-bold">
                  Me apetece…
                </h2>
                <Button asChild variant="outline" size="sm">
                  <Link href="/me-apetece">
                    <Sparkles aria-hidden />
                    Lanzar
                  </Link>
                </Button>
              </div>
              {liveCravings.length > 0 ? (
                <ul className="flex flex-col gap-3">
                  {liveCravings.map((c) => (
                    <li key={c.id}>
                      <CravingCard craving={c} />
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">
                  ¿Una caña, un café? Lánzalo a tu cuadrilla y a ver quién se apunta.
                </p>
              )}
            </section>
          ) : null}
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
