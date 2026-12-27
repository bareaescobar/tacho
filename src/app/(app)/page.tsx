import { Plus, Search, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import Link from "next/link";

import { CravingCard } from "@/components/cravings/CravingCard";
import { FirstStepsCard } from "@/components/onboarding/FirstStepsCard";
import { RecapTeaser } from "@/components/recap/RecapTeaser";
import { PageHeader } from "@/components/layout/PageHeader";
import { PlanCard } from "@/components/plan/PlanCard";
import { CalendarView } from "@/components/plans/CalendarView";
import { PlansViewToggle } from "@/components/plans/PlansViewToggle";
import { PushNudge } from "@/components/push/PushNudge";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { groupPlans, toPlansView, type PlansView } from "@/lib/plans/groups";
import { PLANS_VIEW_COOKIE } from "@/lib/preferences/cookies";
import { toCravingCard } from "@/server/craving-view";
import { getCravings } from "@/server/cravings";
import { getFirstStepsData } from "@/server/first-steps";
import { getHomePlans } from "@/server/plans";
import { getSiteUrl } from "@/server/site";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Planes" };

/** Planes: lo primero que ves. En lista o en calendario, como lo dejaras. */
const GROUP_EMOJI: Record<string, string> = {
  today: "☀️",
  week: "🗓️",
  later: "🔭",
  undated: "🤔",
};

export default async function PlansPage({ searchParams }: PageProps<"/">) {
  const { eliminado, vista, mes, dia } = await searchParams;
  const saved = toPlansView((await cookies()).get(PLANS_VIEW_COOKIE)?.value);
  const view: PlansView = toPlansView(vista) ?? (mes || dia ? "calendario" : (saved ?? "lista"));
  const [deletedLine, tipLine] = await Promise.all([
    eliminado ? sayLine("planDeleted") : null,
    sayLine(view === "calendario" ? "tipCalendar" : "tipHome"),
  ]);

  return (
    <>
      <PageHeader
        title="Planes"
        tacho={tipLine}
        action={
          <div className="flex gap-2">
            <Button asChild variant="ghost" size="icon-sm" className="size-9">
              <Link href="/buscar" aria-label="Buscar planes">
                <Search aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href="/me-apetece">
                <Sparkles aria-hidden />
                Me apetece…
              </Link>
            </Button>
            <Button asChild size="sm" className="hidden md:inline-flex">
              <Link href="/nuevo">
                <Plus aria-hidden />
                Nuevo plan
              </Link>
            </Button>
          </div>
        }
      />
      {deletedLine ? (
        <p role="status" className="mb-4 rounded-2xl border bg-card px-4 py-3 text-sm font-medium">
          {deletedLine}
        </p>
      ) : null}
      <div className="mb-5">
        <PlansViewToggle value={view} />
      </div>
      {view === "calendario" ? <CalendarView mes={mes} dia={dia} /> : <PlansList />}
    </>
  );
}

async function PlansList() {
  const [{ upcoming, pending }, emptyText, nudgeLine, cravings, siteUrl, steps, stepsLine] =
    await Promise.all([
      getHomePlans(),
      sayLine("emptyHome"),
      sayLine("pushNudge"),
      getCravings(),
      getSiteUrl(),
      getFirstStepsData(),
      sayLine("firstSteps"),
    ]);
  const now = new Date();
  // Los «Me apetece» que ya son plan salen en la lista como plan.
  const liveCravings = cravings.filter((c) => !c.planId).map((c) => toCravingCard(c, siteUrl, now));
  const groups = groupPlans(upcoming, new Set(pending.map((p) => p.plan.id)), now);

  const firstStepsCard = (fallback: ReactNode) =>
    steps ? (
      <FirstStepsCard
        myPlanId={steps.myPlanId}
        invited={steps.invited}
        line={stepsLine}
        fallback={fallback}
      />
    ) : (
      fallback
    );

  if (upcoming.length === 0 && liveCravings.length === 0) {
    return (
      <div className="flex flex-col gap-6 md:max-w-3xl">
        {firstStepsCard(null)}
        {steps ? <RecapTeaser /> : null}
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
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 md:max-w-3xl">
      {firstStepsCard(upcoming.length > 0 ? <PushNudge line={nudgeLine} /> : null)}
      {steps ? <RecapTeaser /> : null}

      {pending.length > 0 ? (
        <section aria-labelledby="te-toca" className="flex flex-col gap-3">
          <h2 id="te-toca" className="flex items-center gap-2 text-lg font-bold">
            <span aria-hidden className="motion-safe:animate-wiggle">
              👋
            </span>
            Te toca responder
          </h2>
          <ul className="flex flex-col gap-3">
            {pending.map((s) => (
              <li key={s.plan.id}>
                <PlanCard summary={s} highlight />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {liveCravings.length > 0 ? (
        <section aria-labelledby="me-apetece" className="flex flex-col gap-3">
          <h2 id="me-apetece" className="flex items-center gap-2 text-lg font-bold">
            <span aria-hidden>🍻</span>
            Me apetece…
          </h2>
          <ul className="flex flex-col gap-3">
            {liveCravings.map((c) => (
              <li key={c.id}>
                <CravingCard craving={c} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {groups.map((g) => (
        <section key={g.key} aria-labelledby={`planes-${g.key}`} className="flex flex-col gap-3">
          <h2 id={`planes-${g.key}`} className="flex items-center gap-2 text-lg font-bold">
            <span aria-hidden>{GROUP_EMOJI[g.key]}</span>
            {g.title}
          </h2>
          <ul className="flex flex-col gap-3 md:grid md:grid-cols-2">
            {g.plans.map((s, i) => (
              <li
                key={s.plan.id}
                className="motion-safe:animate-rise"
                style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
              >
                <PlanCard summary={s} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
