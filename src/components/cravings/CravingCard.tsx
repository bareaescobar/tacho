"use client";

import { ArrowRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { joinCraving, leaveCraving } from "@/server/craving-actions";

export type CravingCardData = {
  id: string;
  text: string;
  crewName: string | null;
  crewEmoji: string | null;
  people: string[];
  planId: string | null;
  amIn: boolean;
  mine: boolean;
  shareUrl?: string | null;
};

/** Tarjeta de "Me apetece…": quién se apunta y "Me apunto". */
export function CravingCard({
  craving,
  highlight,
}: {
  craving: CravingCardData;
  highlight?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { planId } = craving;

  function run(action: () => ReturnType<typeof joinCraving>) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (!r.ok) setError(r.message);
    });
  }

  return (
    <article
      aria-label={craving.text}
      className={cn(
        "flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm",
        highlight && "border-primary",
      )}
    >
      <p className="text-xs font-semibold text-muted-foreground">
        {craving.crewName ? `${craving.crewEmoji || "🫂"} ${craving.crewName}` : "👋 Para tu gente"}
      </p>
      <p className="text-base font-bold text-balance">{craving.text}</p>
      <p className="text-sm text-muted-foreground">
        {craving.people.length === 1
          ? `De momento, solo ${craving.people[0]}`
          : `Se apuntan: ${craving.people.join(", ")}`}
      </p>
      <div className="flex flex-wrap gap-2">
        {planId ? (
          <Button asChild>
            <Link href={`/plan/${planId}`}>
              Ver plan
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        ) : null}
        {!craving.amIn ? (
          <Button disabled={pending} onClick={() => run(() => joinCraving(craving.id))}>
            Me apunto
          </Button>
        ) : !planId ? (
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => run(() => leaveCraving(craving.id))}
          >
            {craving.mine ? "Cancelar" : "Ya no me apunto"}
          </Button>
        ) : null}
        {craving.shareUrl && !planId ? (
          <Button asChild variant="outline">
            <a href={craving.shareUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden />
              Mandar al grupo
            </a>
          </Button>
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </article>
  );
}
