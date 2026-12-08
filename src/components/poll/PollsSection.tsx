import { CalendarDays, ListChecks, MapPin } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { buildWhatsAppMessage, whatsappLink, type MessagePlan } from "@/lib/whatsapp/messages";
import type { PollView } from "@/server/polls";

import { PollCard } from "./PollCard";

/** Votaciones del plan en la ficha (PLAN.md §6.2 punto 6 y §6.7). */
export function PollsSection({
  planId,
  polls,
  people,
  myParticipantId,
  isOrganizer,
  open,
  messagePlan,
  shareLink,
}: {
  planId: string;
  polls: PollView[];
  people: { id: string; name: string }[];
  myParticipantId: string | null;
  isOrganizer: boolean;
  open: boolean;
  messagePlan: MessagePlan;
  shareLink: string | null;
}) {
  const canCreate = isOrganizer && open;
  if (polls.length === 0 && !canCreate) return null;
  const openDate = polls.some((p) => !p.isClosed && p.kind === "date");
  const openPlace = polls.some((p) => !p.isClosed && p.kind === "place");

  return (
    <section
      id="votaciones"
      aria-labelledby="votaciones-title"
      className="flex scroll-mt-24 flex-col gap-3"
    >
      <h2 id="votaciones-title" className="px-1 text-sm font-bold text-muted-foreground">
        Votaciones
      </h2>

      {polls.map((poll) => (
        <PollCard
          key={poll.id}
          planId={planId}
          poll={poll}
          people={people}
          myParticipantId={myParticipantId}
          isOrganizer={isOrganizer && open}
          canVote={open}
          shareHref={
            isOrganizer && shareLink
              ? whatsappLink(
                  buildWhatsAppMessage("pollOpen", messagePlan, {
                    link: shareLink,
                    poll: { question: poll.question, options: poll.options.map((o) => o.text) },
                  }),
                )
              : null
          }
        />
      ))}

      {canCreate ? (
        <div className="flex flex-wrap gap-2 rounded-2xl border border-dashed p-3">
          {openDate ? null : (
            <Button asChild variant="outline" size="sm">
              <Link href={`/plan/${planId}/votacion?tipo=fecha`}>
                <CalendarDays aria-hidden />
                Votar fecha
              </Link>
            </Button>
          )}
          {openPlace ? null : (
            <Button asChild variant="outline" size="sm">
              <Link href={`/plan/${planId}/votacion?tipo=sitio`}>
                <MapPin aria-hidden />
                Votar sitio
              </Link>
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <Link href={`/plan/${planId}/votacion?tipo=otra`}>
              <ListChecks aria-hidden />
              Otra votación
            </Link>
          </Button>
        </div>
      ) : null}
    </section>
  );
}
