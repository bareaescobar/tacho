"use client";

import { Check, CircleHelp, Crown, Loader2, MessageCircle, Trash2, Vote, X } from "lucide-react";
import { useOptimistic, useState, useTransition, type ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { POLL_ANSWER_LABEL, type PollAnswer, type PollKind } from "@/lib/polls";
import { cn } from "@/lib/utils";
import { closePoll, deletePoll, votePoll } from "@/server/poll-actions";

/** Lo que necesita el cliente de una votación (ver `PollView` en el servidor). */
export type PollCardData = {
  id: string;
  kind: PollKind;
  question: string;
  isClosed: boolean;
  winnerOptionId: string | null;
  best: string[];
  options: {
    id: string;
    text: string;
    votes: { participantId: string; answer: PollAnswer }[];
    tally: { yes: number; maybe: number; no: number };
  }[];
};

const ANSWERS: { value: PollAnswer; icon: ReactNode; active: string; chip: string }[] = [
  {
    value: "yes",
    icon: <Check aria-hidden />,
    active: "bg-going text-going-foreground border-going",
    chip: "bg-going/15 text-foreground",
  },
  {
    value: "maybe",
    icon: <CircleHelp aria-hidden />,
    active: "bg-maybe text-maybe-foreground border-maybe",
    chip: "bg-maybe/25 text-foreground",
  },
  {
    value: "no",
    icon: <X aria-hidden />,
    active: "bg-destructive text-destructive-foreground border-destructive",
    chip: "bg-muted text-muted-foreground line-through",
  },
];

const PICK_LABEL: Record<PollKind, string> = {
  date: "Fijar esta fecha",
  place: "Elegir este sitio",
  generic: "Elegir esta",
};

const PICK_DESCRIPTION: Record<PollKind, string> = {
  date: "Se cierra la votación y el plan queda con esta fecha.",
  place: "Se cierra la votación y este pasa a ser el lugar oficial.",
  generic: "Se cierra la votación con este resultado.",
};

export function PollCard({
  planId,
  poll,
  people,
  myParticipantId,
  isOrganizer,
  canVote,
  shareHref,
}: {
  planId: string;
  poll: PollCardData;
  people: { id: string; name: string }[];
  myParticipantId: string | null;
  isOrganizer: boolean;
  canVote: boolean;
  /** wa.me con el aviso "¡A votar!" (solo quien organiza). */
  shareHref: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const mine = Object.fromEntries(
    poll.options.flatMap((o) =>
      o.votes.filter((v) => v.participantId === myParticipantId).map((v) => [o.id, v.answer]),
    ),
  ) as Record<string, PollAnswer>;
  const [myVotes, setMyVote] = useOptimistic(
    mine,
    (state, { optionId, answer }: { optionId: string; answer: PollAnswer | null }) => {
      const next = { ...state };
      if (answer) next[optionId] = answer;
      else delete next[optionId];
      return next;
    },
  );
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const voted = new Set(poll.options.flatMap((o) => o.votes.map((v) => v.participantId)));
  const missing = people.filter((p) => !voted.has(p.id));
  const open = !poll.isClosed;
  const winner = poll.options.find((o) => o.id === poll.winnerOptionId);

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.message ?? "Ojú, algo ha fallado. ¿Lo intentamos otra vez?");
    });
  }

  function vote(optionId: string, answer: PollAnswer) {
    const next = myVotes[optionId] === answer ? null : answer;
    startTransition(async () => {
      setMyVote({ optionId, answer: next });
      const result = await votePoll(planId, optionId, next);
      if (!result.ok) setError(result.message);
    });
  }

  return (
    <article
      aria-label={poll.question}
      className={cn(
        "flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground",
        open && "border-2 border-maybe/50",
      )}
    >
      <header className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-maybe/25">
          <Vote className="size-5" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h3 className="leading-tight font-bold">{poll.question}</h3>
          <p className="text-xs text-muted-foreground">
            {open
              ? `${voted.size} de ${people.length} han votado`
              : winner
                ? `Cerrada · Ganó: ${winner.text}`
                : "Cerrada sin elegir"}
          </p>
        </div>
        {open ? null : <Badge variant="secondary">Cerrada</Badge>}
      </header>

      {open || !winner ? (
        <ul className="flex flex-col gap-3">
          {poll.options.map((o) => {
            const isBest = poll.best.includes(o.id);
            return (
              <li
                key={o.id}
                className={cn(
                  "flex flex-col gap-2 rounded-xl border p-3",
                  isBest && "border-going bg-going/5",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="min-w-0 flex-1 font-semibold">{o.text}</span>
                  {isBest ? (
                    <Badge variant="going">
                      <Crown className="size-3" aria-hidden />
                      La mejor
                    </Badge>
                  ) : null}
                </div>

                <p className="text-xs text-muted-foreground">
                  {o.tally.yes} sí · {o.tally.maybe} si hace falta · {o.tally.no} no
                </p>

                {o.votes.length > 0 ? (
                  <ul className="flex flex-wrap gap-1" aria-label={`Votos de ${o.text}`}>
                    {o.votes.map((v) => (
                      <li
                        key={v.participantId}
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          ANSWERS.find((a) => a.value === v.answer)?.chip,
                        )}
                        title={POLL_ANSWER_LABEL[v.answer]}
                      >
                        {nameOf.get(v.participantId) ?? "Alguien"}
                        <span className="sr-only">: {POLL_ANSWER_LABEL[v.answer]}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {open && canVote && myParticipantId ? (
                  <div
                    role="group"
                    aria-label={`Tu voto para ${o.text}`}
                    className="grid grid-cols-3 gap-1.5"
                  >
                    {ANSWERS.map((a) => {
                      const active = myVotes[o.id] === a.value;
                      return (
                        <Button
                          key={a.value}
                          type="button"
                          variant="outline"
                          size="sm"
                          aria-pressed={active}
                          onClick={() => vote(o.id, a.value)}
                          className={cn("h-10 px-1 text-xs sm:text-sm", active && a.active)}
                        >
                          {a.icon}
                          {POLL_ANSWER_LABEL[a.value]}
                        </Button>
                      );
                    })}
                  </div>
                ) : null}

                {open && isOrganizer ? (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        type="button"
                        size="sm"
                        variant={isBest ? "default" : "ghost"}
                        className="w-fit"
                        disabled={pending}
                      >
                        {PICK_LABEL[poll.kind]}
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>¿{o.text}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          {PICK_DESCRIPTION[poll.kind]}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Volver</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={() => run(() => closePoll(planId, poll.id, o.id))}
                        >
                          {PICK_LABEL[poll.kind]}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      {open && missing.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          Faltan por votar: {missing.map((p) => p.name).join(", ")}
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}

      {isOrganizer ? (
        <div className="flex flex-wrap gap-2 border-t pt-3">
          {open && shareHref ? (
            <Button asChild size="sm" variant="outline">
              <a href={shareHref} target="_blank" rel="noopener noreferrer">
                <MessageCircle aria-hidden />
                Avisar por WhatsApp
              </a>
            </Button>
          ) : null}
          {open ? (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => run(() => closePoll(planId, poll.id, null))}
            >
              Cerrar sin elegir
            </Button>
          ) : null}
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" size="sm" variant="ghost" className="text-destructive">
                {pending ? (
                  <Loader2 className="animate-spin" aria-hidden />
                ) : (
                  <Trash2 aria-hidden />
                )}
                Borrar votación
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Borrar «{poll.question}»?</AlertDialogTitle>
                <AlertDialogDescription>Se pierden todos los votos.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Volver</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => run(() => deletePoll(planId, poll.id))}
                >
                  Borrar
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      ) : null}
    </article>
  );
}
