"use client";

import { Euro, Check, Hand, Loader2, Plus, ShoppingBasket, Sparkles, X } from "lucide-react";
import { useState, useTransition, type FormEvent } from "react";

import { useUndoableDelete } from "@/components/feedback/useUndoableDelete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BRING_CATEGORY_EMOJI, summarize, summaryText, type BringSuggestion } from "@/lib/bring";
import { cn } from "@/lib/utils";

import {
  addBringItem,
  addBringSuggestions,
  deleteBringItem,
  setBringItemDone,
  takeBringItem,
  type BringResult,
} from "./actions";
import type { BringItemView } from "./data";

/** "Quién trae qué" en la ficha del plan (PLAN.md §6.8). */
export function BringListCard({
  planId,
  items,
  people,
  myParticipantId,
  myUserId,
  isOrganizer,
  open,
  suggestions,
  expensesEnabled = false,
}: {
  planId: string;
  items: BringItemView[];
  people: { id: string; name: string }[];
  myParticipantId: string | null;
  myUserId: string | null;
  isOrganizer: boolean;
  open: boolean;
  suggestions: BringSuggestion[];
  expensesEnabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const undo = useUndoableDelete(setError);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const canEdit = open && !!myParticipantId;

  function run(id: string | null, action: () => Promise<BringResult>, after?: () => void) {
    setError(null);
    setBusyId(id);
    startTransition(async () => {
      const result = await action();
      setBusyId(null);
      if (!result.ok) setError(result.message);
      else after?.();
    });
  }

  function add(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    run(
      "new",
      () => addBringItem(planId, { name, quantity }),
      () => {
        setName("");
        setQuantity("");
      },
    );
  }

  const summary = summarize(items);

  return (
    <section
      aria-labelledby="bring-title"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <ShoppingBasket className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="bring-title" className="font-bold">
            Quién trae qué
          </h2>
          <p className="text-xs text-muted-foreground">{summaryText(summary)}</p>
        </div>
      </header>

      {items.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {items
            .filter((item) => !undo.hidden.has(item.id))
            .map((item) => {
              const mine = !!myParticipantId && item.assignedParticipantId === myParticipantId;
              const owner = item.assignedParticipantId
                ? (nameOf.get(item.assignedParticipantId) ?? "Alguien")
                : null;
              const canDelete =
                open &&
                (isOrganizer || (item.createdBy === myUserId && !item.assignedParticipantId));
              const busy = busyId === item.id;
              return (
                <li
                  key={item.id}
                  className={cn(
                    "flex flex-wrap items-center gap-2 rounded-xl border p-2.5",
                    !owner && "border-maybe/60 bg-maybe/10",
                  )}
                >
                  <span aria-hidden className="text-lg">
                    {item.isDone ? "✅" : BRING_CATEGORY_EMOJI[item.category]}
                  </span>
                  <div className="flex min-w-[9rem] flex-1 basis-36 flex-col">
                    <span
                      className={cn(
                        "font-semibold",
                        item.isDone && "text-muted-foreground line-through",
                      )}
                    >
                      {item.name}
                      {item.quantity ? (
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          · {item.quantity}
                        </span>
                      ) : null}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {mine ? "Lo llevas tú" : owner ? `Lo lleva ${owner}` : "Sin dueño"}
                    </span>
                  </div>

                  <div className="ml-auto flex shrink-0 items-center gap-1">
                    {busy ? (
                      <Loader2
                        className="size-4 animate-spin text-muted-foreground"
                        aria-label="Guardando"
                      />
                    ) : null}

                    {canEdit && !owner ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={pending}
                        onClick={() => run(item.id, () => takeBringItem(planId, item.id, true))}
                        aria-label={`Lo llevo yo: ${item.name}`}
                      >
                        <Hand aria-hidden />
                        Lo llevo yo
                      </Button>
                    ) : null}

                    {canEdit && mine ? (
                      <>
                        <Button
                          type="button"
                          size="sm"
                          variant={item.isDone ? "default" : "outline"}
                          aria-pressed={item.isDone}
                          disabled={pending}
                          onClick={() =>
                            run(item.id, () => setBringItemDone(planId, item.id, !item.isDone))
                          }
                          aria-label={`Ya lo tengo: ${item.name}`}
                        >
                          <Check aria-hidden />
                          Ya lo tengo
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          disabled={pending}
                          onClick={() => run(item.id, () => takeBringItem(planId, item.id, false))}
                          aria-label={`Soltar ${item.name}`}
                        >
                          Soltar
                        </Button>
                        {expensesEnabled ? (
                          <Button asChild size="sm" variant="ghost">
                            <a
                              href={`/plan/${planId}?gasto=${encodeURIComponent(item.name)}#gastos`}
                              aria-label={`Apuntar gasto: ${item.name}`}
                            >
                              <Euro aria-hidden />
                            </a>
                          </Button>
                        ) : null}
                      </>
                    ) : null}

                    {canDelete ? (
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        disabled={pending}
                        onClick={() =>
                          undo.remove(item.id, item.name, () => deleteBringItem(planId, item.id))
                        }
                        aria-label={`Quitar ${item.name}`}
                      >
                        <X aria-hidden />
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Todavía no hay nada. Apunta lo que haga falta y cada uno se pide algo.
        </p>
      )}

      {canEdit && suggestions.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            <Sparkles className="size-4 text-primary" aria-hidden />
            Sugerencias
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <Button
                key={s.name}
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => run("new", () => addBringSuggestions(planId, [s]))}
                aria-label={`Añadir ${s.name}`}
              >
                <Plus aria-hidden />
                {s.name}
              </Button>
            ))}
            {suggestions.length > 1 ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={pending}
                onClick={() => run("new", () => addBringSuggestions(planId, suggestions))}
              >
                Añadir todas
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}

      {canEdit ? (
        <form onSubmit={add} className="flex flex-wrap items-end gap-2">
          <div className="flex min-w-40 flex-[2] flex-col gap-1">
            <Label htmlFor="bring-name">Añadir algo</Label>
            <Input
              id="bring-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Hielo, pan, altavoz…"
              maxLength={80}
            />
          </div>
          <div className="flex min-w-24 flex-1 flex-col gap-1">
            <Label htmlFor="bring-qty">Cantidad</Label>
            <Input
              id="bring-qty"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="2 bolsas"
              maxLength={40}
            />
          </div>
          <Button type="submit" size="lg" disabled={pending || !name.trim()}>
            {busyId === "new" ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : (
              <Plus aria-hidden />
            )}
            Añadir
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
