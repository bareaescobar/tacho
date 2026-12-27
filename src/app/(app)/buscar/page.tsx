import { Search } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components/layout/PageHeader";
import { PlanCard } from "@/components/plan/PlanCard";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Input } from "@/components/ui/input";
import { searchPlans } from "@/lib/plans/search";
import { getSearchablePlans } from "@/server/plans";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Buscar planes" };

/** Buscar entre todos mis planes, también los pasados. */
export default async function SearchPage({ searchParams }: PageProps<"/buscar">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 80) : "";
  const results = query
    ? searchPlans(
        (await getSearchablePlans()).map((s) => ({
          ...s,
          id: s.plan.id,
          title: s.plan.title,
          description: s.plan.description,
          starts_at: s.plan.starts_at,
        })),
        query,
      )
    : [];

  return (
    <>
      <PageHeader title="Buscar planes" back={{ href: "/", label: "Volver a Planes" }} />
      <form role="search" action="/buscar" className="relative mb-6 md:max-w-xl">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          name="q"
          defaultValue={query}
          placeholder="Título, sitio…"
          aria-label="Buscar planes"
          autoFocus={!query}
          enterKeyHint="search"
          className="h-12 rounded-2xl pl-10 text-base"
        />
      </form>
      {!query ? null : results.length === 0 ? (
        <TachoSays pose="piensa" className="py-8">
          {await sayLine("searchEmpty")}
        </TachoSays>
      ) : (
        <section aria-label="Resultados" className="flex flex-col gap-3 md:max-w-3xl">
          <p className="text-sm text-muted-foreground" role="status">
            {results.length === 1 ? "1 plan" : `${results.length} planes`}
          </p>
          <ul className="flex flex-col gap-3 md:grid md:grid-cols-2">
            {results.map((s) => (
              <li key={s.plan.id}>
                <PlanCard summary={s} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
