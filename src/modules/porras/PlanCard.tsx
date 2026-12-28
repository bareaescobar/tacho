"use client";

import { Lock, Trophy, X } from "lucide-react";
import { useState, useTransition } from "react";

import { useUndoableDelete } from "@/components/feedback/useUndoableDelete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { porraWinners } from "@/lib/porras";
import { cn } from "@/lib/utils";

import type { ModulePerson } from "../shared/types";
import { closePorra, createPorra, deletePorra, saveGuess } from "./actions";
import type { PorraView } from "./data";

export function PorrasCard({
  planId,
  porras,
  people,
  canEdit,
  isOrganizer,
}: {
  planId: string;
  porras: PorraView[];
  people: ModulePerson[];
  canEdit: boolean;
  isOrganizer: boolean;
}) {
  const [question, setQuestion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const undo = useUndoableDelete(setError);
  const me = people.find((p) => p.isMe)?.id ?? null;
  const run = (fn: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) =>
    startTransition(async () => {
      const r = await fn();
      setError(r.ok ? null : (r.message ?? null));
      if (r.ok) after?.();
    });
  const visible = porras.filter((p) => !undo.hidden.has(p.id));

  return (
    <section
      id="porras"
      aria-labelledby="porras-title"
      className="flex scroll-mt-24 flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Trophy className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="porras-title" className="font-semibold">
            Porras
          </h3>
          <p className="text-sm text-muted-foreground">
            Las apuestas no se ven hasta que se cierra.
          </p>
        </div>
      </header>

      <ul className="flex flex-col gap-3" aria-label="Porras del plan">
        {visible.map((p) => (
          <Porra
            key={p.id}
            planId={planId}
            porra={p}
            people={people}
            me={me}
            canEdit={canEdit}
            canManage={canEdit && (p.createdBy === me || isOrganizer)}
            pending={pending}
            run={run}
            onDelete={() => undo.remove(p.id, p.question, () => deletePorra(planId, p.id))}
          />
        ))}
      </ul>

      {canEdit ? (
        <form
          aria-label="Nueva porra"
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () => createPorra(planId, question),
              () => setQuestion(""),
            );
          }}
        >
          <Input
            aria-label="Pregunta de la porra"
            value={question}
            maxLength={140}
            placeholder="¿A qué hora llega Edu?"
            onChange={(e) => setQuestion(e.target.value)}
          />
          <Button type="submit" disabled={pending || !question.trim()}>
            Crear porra
          </Button>
        </form>
      ) : null}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function Porra({
  planId,
  porra,
  people,
  me,
  canEdit,
  canManage,
  pending,
  run,
  onDelete,
}: {
  planId: string;
  porra: PorraView;
  people: ModulePerson[];
  me: string | null;
  canEdit: boolean;
  canManage: boolean;
  pending: boolean;
  run: (fn: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) => void;
  onDelete: () => void;
}) {
  const mine = porra.guesses.find((g) => g.participantId === me)?.guess ?? "";
  const [guess, setGuess] = useState(mine);
  const [result, setResult] = useState("");
  const closed = !!porra.closedAt;
  const name = (id: string) =>
    id === me ? "Tú" : (people.find((p) => p.id === id)?.name ?? "Alguien");
  const winners =
    closed && porra.result
      ? new Set(
          porraWinners(
            porra.guesses.flatMap((g) =>
              g.guess ? [{ participantId: g.participantId, guess: g.guess }] : [],
            ),
            porra.result,
          ),
        )
      : new Set<string>();

  return (
    <li className="flex flex-col gap-2 rounded-xl border p-3" aria-label={porra.question}>
      <div className="flex items-start gap-2">
        <p className="flex-1 font-semibold">{porra.question}</p>
        {canManage ? (
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={`Quitar porra ${porra.question}`}
            onClick={onDelete}
          >
            <X aria-hidden />
          </Button>
        ) : null}
      </div>

      {closed ? (
        <>
          <p className="rounded-lg bg-going/15 px-2.5 py-1.5 text-sm font-semibold">
            Resultado: {porra.result}
          </p>
          <ul className="flex flex-col gap-1 text-sm" aria-label="Apuestas">
            {porra.guesses.map((g) => (
              <li
                key={g.participantId}
                className={cn("flex gap-2", winners.has(g.participantId) && "font-bold")}
              >
                <span className="flex-1">
                  {winners.has(g.participantId) ? "🏆 " : ""}
                  {name(g.participantId)}
                </span>
                <span>{g.guess}</span>
              </li>
            ))}
          </ul>
          {winners.size === 0 ? (
            <p className="text-xs text-muted-foreground">Nadie la ha clavado. 🙈</p>
          ) : null}
          {canManage ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-fit"
              disabled={pending}
              onClick={() => run(() => closePorra(planId, porra.id, ""))}
            >
              Reabrir
            </Button>
          ) : null}
        </>
      ) : (
        <>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Lock className="size-3" aria-hidden />
            {porra.guesses.length
              ? `Han apostado: ${porra.guesses.map((g) => name(g.participantId)).join(", ")}`
              : "Nadie ha apostado todavía"}
          </p>
          {canEdit && me ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => saveGuess(planId, porra.id, guess));
              }}
            >
              <Input
                aria-label="Tu apuesta"
                value={guess}
                maxLength={80}
                placeholder="Tu apuesta"
                onChange={(e) => setGuess(e.target.value)}
              />
              <Button
                type="submit"
                variant="outline"
                disabled={pending || !guess.trim() || guess.trim() === mine}
              >
                {mine ? "Cambiar" : "Apostar"}
              </Button>
            </form>
          ) : null}
          {canManage ? (
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => closePorra(planId, porra.id, result));
              }}
            >
              <Input
                aria-label="Resultado"
                value={result}
                maxLength={80}
                placeholder="Resultado final"
                onChange={(e) => setResult(e.target.value)}
              />
              <Button type="submit" variant="secondary" disabled={pending || !result.trim()}>
                Cerrar porra
              </Button>
            </form>
          ) : null}
        </>
      )}
    </li>
  );
}
