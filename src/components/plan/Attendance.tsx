import { Crown } from "lucide-react";

import { UserAvatar } from "@/components/profile/UserAvatar";
import { RSVP_GROUP_LABEL, RSVP_GROUP_ORDER, groupByRsvp, type Rsvp } from "@/lib/plans/status";
import { cn } from "@/lib/utils";
import type { ParticipantView } from "@/server/plans";

const DOT: Record<Rsvp, string> = {
  going: "bg-going",
  partial: "bg-going/60",
  maybe: "bg-maybe",
  not_going: "bg-destructive",
  pending: "bg-muted-foreground/40",
};

/** Asistencia agrupada: Van · Un rato · Quizá · No van · Sin responder (PLAN.md §6.2). */
export function Attendance({ participants }: { participants: ParticipantView[] }) {
  const groups = groupByRsvp(participants.filter((p) => !p.isSubstitute));
  const substitutes = participants
    .filter((p) => p.isSubstitute && (p.rsvp === "going" || p.rsvp === "partial"))
    .sort((a, b) => (a.respondedAt ?? "").localeCompare(b.respondedAt ?? ""));
  return (
    <div className="flex flex-col gap-4">
      {substitutes.length > 0 ? (
        <section aria-labelledby="grupo-suplentes" className="order-1 flex flex-col gap-2">
          <h3 id="grupo-suplentes" className="flex items-center gap-2 text-sm font-semibold">
            <span className="size-2.5 rounded-full border-2 border-going" aria-hidden />
            Suplentes
            <span className="font-normal text-muted-foreground">{substitutes.length}</span>
          </h3>
          <ol className="flex flex-col gap-1">
            {substitutes.map((p, i) => (
              <li key={p.id} className="flex min-h-11 items-center gap-3 rounded-xl px-1">
                <span className="w-5 text-center text-sm font-bold text-muted-foreground">
                  {i + 1}
                </span>
                <UserAvatar name={p.name} src={p.avatarUrl} size="sm" />
                <span className="truncate text-sm font-medium">
                  {p.name}
                  {p.isMe ? <span className="text-muted-foreground"> (tú)</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {RSVP_GROUP_ORDER.filter((key) => groups[key].length > 0).map((key) => (
        <section
          key={key}
          aria-labelledby={`grupo-${key}`}
          className={cn(
            "flex flex-col gap-2",
            key === "going" || key === "partial" ? "" : "order-2",
          )}
        >
          <h3 id={`grupo-${key}`} className="flex items-center gap-2 text-sm font-semibold">
            <span className={cn("size-2.5 rounded-full", DOT[key])} aria-hidden />
            {RSVP_GROUP_LABEL[key]}
            <span className="font-normal text-muted-foreground">{groups[key].length}</span>
          </h3>
          <ul className="flex flex-col gap-1">
            {groups[key].map((p) => (
              <li key={p.id} className="flex min-h-11 items-center gap-3 rounded-xl px-1">
                <UserAvatar name={p.name} src={p.avatarUrl} size="sm" />
                <div className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-1.5 truncate text-sm font-medium">
                    {p.name}
                    {p.isMe ? <span className="text-muted-foreground">(tú)</span> : null}
                    {p.role !== "guest" ? (
                      <Crown className="size-3.5 text-primary" aria-label="Organiza" />
                    ) : null}
                  </span>
                  {p.rsvpNote ? (
                    <span className="truncate text-xs text-muted-foreground">{p.rsvpNote}</span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
