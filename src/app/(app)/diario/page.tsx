/* eslint-disable @next/next/no-img-element -- portadas con URL firmada que caduca. */
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/PageHeader";
import { TachoSays } from "@/components/tacho/TachoSays";
import { formatPlanDate } from "@/lib/dates";
import { groupByMonth, ratingFace, REVIEW_TAGS } from "@/lib/diary";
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

  return (
    <>
      <PageHeader
        title="Diario"
        description="Tus planes pasados. Las valoraciones son privadas: solo las ves tú."
        tacho={await sayLine("tipDiary")}
      />
      <div className="flex flex-col gap-8">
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
