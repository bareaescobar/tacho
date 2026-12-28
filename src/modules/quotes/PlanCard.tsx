"use client";

import { Quote, X } from "lucide-react";
import { useState, useTransition } from "react";

import { useUndoableDelete } from "@/components/feedback/useUndoableDelete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import type { ModulePerson } from "../shared/types";
import { addQuote, deleteQuote } from "./actions";
import type { QuoteView } from "./data";

export function QuotesCard({
  planId,
  quotes,
  people,
  canEdit,
  isOrganizer,
}: {
  planId: string;
  quotes: QuoteView[];
  people: ModulePerson[];
  canEdit: boolean;
  isOrganizer: boolean;
}) {
  const [quote, setQuote] = useState("");
  const [saidBy, setSaidBy] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const undo = useUndoableDelete(setError);
  const me = people.find((p) => p.isMe)?.id ?? null;
  const visible = quotes.filter((q) => !undo.hidden.has(q.id));

  return (
    <section
      id="frases"
      aria-labelledby="quotes-title"
      className="flex scroll-mt-24 flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Quote className="size-5" aria-hidden />
        </span>
        <h3 id="quotes-title" className="flex-1 font-semibold">
          Frases del plan
        </h3>
      </header>

      {visible.length ? (
        <ul className="flex flex-col gap-2" aria-label="Frases">
          {visible.map((q, i) => (
            <li
              key={q.id}
              className={`flex items-start gap-2 rounded-xl p-3 motion-safe:animate-rise ${i % 2 ? "bg-azulejo/10" : "bg-maybe/15"}`}
            >
              <figure className="flex-1">
                <blockquote className="text-lg font-semibold text-balance">«{q.quote}»</blockquote>
                {q.saidBy ? (
                  <figcaption className="text-sm text-muted-foreground">— {q.saidBy}</figcaption>
                ) : null}
              </figure>
              {canEdit && (q.addedBy === me || isOrganizer) ? (
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Quitar frase ${q.quote}`}
                  onClick={() => undo.remove(q.id, "la frase", () => deleteQuote(planId, q.id))}
                >
                  <X aria-hidden />
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">¿Alguien dijo algo para enmarcar? Apúntalo.</p>
      )}

      {canEdit ? (
        <form
          aria-label="Añadir frase"
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            startTransition(async () => {
              const r = await addQuote(planId, quote, saidBy);
              setError(r.ok ? null : r.message);
              if (r.ok) {
                setQuote("");
                setSaidBy("");
              }
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="quote-text">Frase</Label>
            <Input
              id="quote-text"
              value={quote}
              maxLength={200}
              placeholder="¡Hoy es el mejor día de mi vida!"
              onChange={(e) => setQuote(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Input
              aria-label="Quién la dijo"
              value={saidBy}
              maxLength={60}
              placeholder="Quién la dijo (opcional)"
              onChange={(e) => setSaidBy(e.target.value)}
            />
            <Button type="submit" disabled={pending || !quote.trim()}>
              Guardar frase
            </Button>
          </div>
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
