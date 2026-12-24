"use client";

import { Check, CircleHelp, Clock, Loader2, X, type LucideIcon } from "lucide-react";
import { useOptimistic, useState, useTransition, type CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  RSVP_ACTION_LABEL,
  RSVP_NOTE_MAX_LENGTH,
  type Rsvp,
  type RsvpAnswer,
} from "@/lib/plans/rsvp-ui";
import { cn } from "@/lib/utils";
import { respondToPlan } from "@/server/plan-actions";

const OPTIONS: { value: RsvpAnswer; icon: LucideIcon; active: string }[] = [
  { value: "going", icon: Check, active: "bg-going text-going-foreground border-going" },
  { value: "partial", icon: Clock, active: "bg-going/80 text-going-foreground border-going" },
  { value: "maybe", icon: CircleHelp, active: "bg-maybe text-maybe-foreground border-maybe" },
  {
    value: "not_going",
    icon: X,
    active: "bg-destructive text-destructive-foreground border-destructive",
  },
];

type Lines = { going: string; maybe: string; notGoing: string };

/** Confeti de emojis al decir «Voy» (decorativo). */
const BURST = [
  { e: "🎉", x: "-70px", y: "-56px", r: "-25deg" },
  { e: "✨", x: "-30px", y: "-72px", r: "10deg" },
  { e: "🥳", x: "8px", y: "-80px", r: "-8deg" },
  { e: "✨", x: "44px", y: "-64px", r: "20deg" },
  { e: "💃", x: "78px", y: "-48px", r: "15deg" },
  { e: "👏", x: "-50px", y: "-30px", r: "-15deg" },
];

function Burst() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-[12%] z-10 hidden motion-safe:block"
    >
      {BURST.map((b, i) => (
        <span
          key={i}
          className="absolute animate-burst text-xl"
          style={
            {
              "--burst-x": b.x,
              "--burst-y": b.y,
              "--burst-r": b.r,
              animationDelay: `${i * 35}ms`,
            } as CSSProperties
          }
        >
          {b.e}
        </span>
      ))}
    </span>
  );
}

/** Mi respuesta: cuatro botones en una fila y nota opcional (PLAN.md §6.6). */
export function RsvpPanel({
  planId,
  rsvp,
  note,
  lines,
  seatHint,
}: {
  planId: string;
  rsvp: Rsvp;
  note: string | null;
  lines: Lines;
  /** Deporte: "Estás de suplente (n.º 1)" o "Está completo…". */
  seatHint?: string | null;
}) {
  const [current, setCurrent] = useState<{ rsvp: Rsvp; note: string | null }>({ rsvp, note });
  const [optimistic, setOptimistic] = useOptimistic(current);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);
  const [noteDraft, setNoteDraft] = useState(note ?? "");
  const [showNote, setShowNote] = useState(rsvp === "partial" || !!note);
  const [bounce, setBounce] = useState(0);
  const [party, setParty] = useState(0);

  function send(next: RsvpAnswer, nextNote: string | null) {
    setMessage(null);
    startTransition(async () => {
      setOptimistic({ rsvp: next, note: nextNote });
      const result = await respondToPlan(planId, next, nextNote ?? undefined);
      if (!result.ok) {
        setMessage({ text: result.message, error: true });
        return;
      }
      setCurrent({ rsvp: next, note: nextNote });
      setMessage({
        text:
          next === "going" || next === "partial"
            ? lines.going
            : next === "maybe"
              ? lines.maybe
              : lines.notGoing,
      });
    });
  }

  function choose(value: RsvpAnswer) {
    if (value === "partial") setShowNote(true);
    setBounce((b) => b + 1);
    if (value === "going" && optimistic.rsvp !== "going") setParty((p) => p + 1);
    send(value, noteDraft.trim() || null);
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="¿Vas?" className="relative grid grid-cols-4 gap-1.5">
        {party > 0 ? <Burst key={party} /> : null}
        {OPTIONS.map(({ value, icon: Icon, active }) => {
          const selected = optimistic.rsvp === value;
          return (
            <button
              key={selected ? `${value}-${bounce}` : value}
              type="button"
              aria-pressed={selected}
              disabled={pending}
              onClick={() => choose(value)}
              className={cn(
                "flex min-h-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl border-2 bg-card px-1 py-1.5 text-sm leading-tight font-bold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-wait motion-safe:active:scale-95 md:flex-row md:gap-2 md:text-base",
                selected
                  ? cn(active, bounce > 0 && "motion-safe:animate-pop")
                  : "border-border hover:bg-secondary",
              )}
            >
              <Icon className="size-5" aria-hidden />
              {RSVP_ACTION_LABEL[value]}
            </button>
          );
        })}
      </div>

      {seatHint ? (
        <p className="rounded-xl bg-secondary px-3 py-2 text-sm font-medium">{seatHint}</p>
      ) : null}

      {showNote ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            const answer = optimistic.rsvp === "pending" ? "going" : optimistic.rsvp;
            send(answer, noteDraft.trim() || null);
          }}
        >
          <Label htmlFor="rsvp-note">Nota (opcional)</Label>
          <div className="flex gap-2">
            <Input
              id="rsvp-note"
              value={noteDraft}
              maxLength={RSVP_NOTE_MAX_LENGTH}
              placeholder="Llego a las 22:00, solo a comer…"
              onChange={(e) => setNoteDraft(e.target.value)}
            />
            <Button type="submit" variant="outline" size="lg" disabled={pending}>
              Guardar
            </Button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="w-fit cursor-pointer text-sm font-medium text-primary underline-offset-4 hover:underline"
          onClick={() => setShowNote(true)}
        >
          Añadir una nota
        </button>
      )}

      <p
        role="status"
        className={cn(
          "min-h-5 text-sm font-medium",
          message?.error ? "text-destructive" : "text-foreground",
        )}
      >
        {pending ? (
          <Loader2 className="inline size-4 animate-spin" aria-label="Guardando" />
        ) : (
          message?.text
        )}
      </p>
    </div>
  );
}
