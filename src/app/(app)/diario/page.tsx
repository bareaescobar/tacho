/* eslint-disable @next/next/no-img-element -- portadas con URL firmada que caduca. */
import type { Metadata } from "next";
import { Search } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { formatPlanDate } from "@/lib/dates";
import { groupByMonth, ratingFace, REVIEW_TAGS } from "@/lib/diary";
import { aYearAgo } from "@/lib/people";
import { getDiary } from "@/server/diary";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Diario" };

const TAG_LABEL = new Map<string, string>(REVIEW_TAGS.map((t) => [t.key, `${t.emoji} ${t.label}`]));

export default async function DiaryPage() {
  const entries = await getDiary();
  if (!entries.length) {
    return (
      <>
        <PageHeader title="Diario" description="Tus planes pasados, fotos y valoraciones." />
        <TachoSays pose="foto" className="py-10">
          {await sayLine("emptyDiary")}
        </TachoSays>
      </>
    );
  }

  const memories = aYearAgo(entries).slice(0, 2);
  return (
    <>
      <PageHeader
        title="Diario"
        description="Tus planes pasados. Las valoraciones son privadas: solo las ves tú."
        tacho={await sayLine("tipDiary")}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href="/buscar">
              <Search aria-hidden />
              Buscar
            </Link>
          </Button>
        }
      />
      <div className="flex flex-col gap-8">
        {memories.length > 0 ? (
          <section
            aria-labelledby="hace-un-ano"
            className="flex flex-col gap-2 rounded-2xl border bg-card p-4 text-card-foreground"
          >
            <h2 id="hace-un-ano" className="font-bold">
              Hace un año…
            </h2>
            <p className="text-sm text-muted-foreground">{await sayLine("yearAgo")}</p>
            <ul className="flex flex-col gap-2 md:flex-row">
              {memories.map((m) => (
                <li key={m.planId} className="md:flex-1">
                  <Link
                    href={`/plan/${m.planId}`}
                    className="flex min-h-14 items-center gap-3 overflow-hidden rounded-xl bg-secondary/60 pr-3 font-semibold underline-offset-4 hover:underline"
                  >
                    {m.coverUrl ? (
                      <img src={m.coverUrl} alt="" className="size-14 shrink-0 object-cover" />
                    ) : (
                      <span
                        aria-hidden
                        className="flex size-14 shrink-0 items-center justify-center text-2xl"
                      >
                        {m.emoji ?? "✨"}
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate">{m.title}</span>
                      <span className="block text-xs font-normal text-muted-foreground">
                        {formatPlanDate(m.startsAt, { allDay: m.allDay })}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {groupByMonth(entries).map((group) => (
          <section
            key={group.key}
            aria-labelledby={`m-${group.key}`}
            className="flex flex-col gap-3"
          >
            <h2
              id={`m-${group.key}`}
              className="text-sm font-bold tracking-wide text-muted-foreground uppercase"
            >
              {group.label}
            </h2>
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {group.entries.map((e) => {
                const face = ratingFace(e.review?.rating);
                return (
                  <li key={e.planId}>
                    <Link
                      href={`/plan/${e.planId}`}
                      className="flex gap-3 overflow-hidden rounded-2xl border bg-card p-3 text-card-foreground transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted text-3xl">
                        {e.coverUrl ? (
                          <img
                            src={e.coverUrl}
                            alt=""
                            loading="lazy"
                            className="size-full object-cover"
                          />
                        ) : (
                          <span aria-hidden>{e.emoji ?? "✨"}</span>
                        )}
                      </div>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="truncate font-bold">
                          {e.emoji ? `${e.emoji} ` : ""}
                          {e.title}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {formatPlanDate(e.startsAt, { allDay: e.allDay })}
                        </span>
                        {face ? (
                          <span className="text-sm">
                            <span aria-hidden>{face.emoji}</span> {face.label}
                            {e.review?.tags.length ? (
                              <span className="text-muted-foreground">
                                {" · "}
                                {e.review.tags.map((t) => TAG_LABEL.get(t) ?? t).join(", ")}
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-sm font-medium text-primary">
                            ¿Qué tal fue? Valóralo
                          </span>
                        )}
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
