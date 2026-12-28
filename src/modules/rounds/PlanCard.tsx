"use client";

import { Beer, Loader2, Undo2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { nextRound, roundCounts } from "@/lib/rounds";
import { cn } from "@/lib/utils";

import type { ModulePerson } from "../shared/types";
import { logRound, undoRound } from "./actions";
import type { RoundView } from "./data";

export function RoundsCard({
  planId,
  people,
  rounds,
  canEdit,
}: {
  planId: string;
  people: ModulePerson[];
  rounds: RoundView[];
  canEdit: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Entran los que van (o han pagado alguna).
  const paidIds = new Set(rounds.map((r) => r.paidBy));
  const crew = people.filter((p) => p.rsvp !== "not_going" || paidIds.has(p.id));
  const next = nextRound(crew, rounds);
  const counts = roundCounts(rounds);
  const label = (p: ModulePerson) => (p.isMe ? "Tú" : p.name);
  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) =>
    startTransition(async () => {
      const r = await fn();
      setError(r.ok ? null : (r.message ?? null));
    });

  return (
    <section
      id="rondas"
      aria-labelledby="rounds-title"
      className="flex scroll-mt-24 flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Beer className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="rounds-title" className="font-semibold">
            Turnos de ronda
          </h3>
          <p className="text-sm text-muted-foreground">
            {rounds.length ? `${rounds.length} rondas pagadas` : "Nadie ha pagado todavía"}
          </p>
        </div>
      </header>

      {next ? (
        <div className="flex items-center gap-3 rounded-xl bg-linear-to-r from-maybe/25 to-primary/15 p-3">
          <span className="text-2xl motion-safe:animate-wiggle" aria-hidden>
            🍻
          </span>
          <p className="flex-1 font-semibold" data-testid="next-round">
            Le toca a {next.isMe ? "ti" : next.name}
          </p>
          {canEdit ? (
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() => run(() => logRound(planId, next.id))}
            >
              {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
              Ya ha pagado
            </Button>
          ) : null}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Cuando haya gente apuntada, aquí sale a quién le toca.
        </p>
      )}

      {crew.length ? (
        <ul className="flex flex-wrap gap-2" aria-label="Rondas por persona">
          {crew.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                disabled={!canEdit || pending}
                onClick={() => run(() => logRound(planId, p.id))}
                aria-label={`${label(p)} paga una ronda`}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium transition-transform hover:bg-secondary/60 disabled:opacity-100 motion-safe:active:scale-95",
                  next?.id === p.id && "border-primary",
                )}
              >
                {label(p)}
                <span className="rounded-full bg-muted px-1.5 text-xs tabular-nums">
                  {counts.get(p.id) ?? 0}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {canEdit && rounds.length ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="w-fit"
          disabled={pending}
          onClick={() => run(() => undoRound(planId))}
        >
          <Undo2 aria-hidden />
          Deshacer la última
        </Button>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
