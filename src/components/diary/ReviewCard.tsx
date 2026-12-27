"use client";

import { Check, Loader2, Lock } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RATING_FACES, REVIEW_TAGS, type ReviewTag } from "@/lib/diary";
import { cn } from "@/lib/utils";
import { saveReview } from "@/server/diary-actions";
import type { MyReview } from "@/server/diary";

/** Valoración privada del plan (PLAN.md §6.12). Solo la ve su dueño. */
export function ReviewCard({
  planId,
  initial,
  intro,
}: {
  planId: string;
  initial: MyReview | null;
  intro: string;
}) {
  const [rating, setRating] = useState<number | null>(initial?.rating ?? null);
  const [tags, setTags] = useState<ReviewTag[]>(initial?.tags ?? []);
  const [note, setNote] = useState(initial?.note ?? "");
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ ok: boolean; message: string } | null>(null);

  const toggle = (t: ReviewTag) =>
    setTags((list) => (list.includes(t) ? list.filter((x) => x !== t) : [...list, t]));

  return (
    <section
      aria-labelledby="review-title"
      className="flex flex-col gap-4 rounded-2xl border border-primary/40 bg-primary/5 p-4"
    >
      <header className="flex flex-col gap-1">
        <h2 id="review-title" className="text-lg font-bold">
          ¿Qué tal fue?
        </h2>
        <p className="text-sm text-muted-foreground">{intro}</p>
      </header>

      <div role="radiogroup" aria-label="Valoración" className="flex justify-between gap-1">
        {RATING_FACES.map((f) => {
          const active = rating === f.value;
          return (
            <button
              key={f.value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={f.label}
              onClick={() => setRating(f.value)}
              className={cn(
                "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border bg-card text-2xl transition-transform focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                active ? "scale-105 border-primary ring-2 ring-primary" : "opacity-70",
              )}
            >
              <span aria-hidden>{f.emoji}</span>
              <span className="text-[10px] font-medium text-muted-foreground">{f.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Etiquetas">
        {REVIEW_TAGS.map((t) => {
          const active = tags.includes(t.key);
          return (
            <Button
              key={t.key}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              aria-pressed={active}
              onClick={() => toggle(t.key)}
              className="rounded-full"
            >
              <span aria-hidden>{t.emoji}</span>
              {t.label}
            </Button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="review-note">Nota</Label>
        <Textarea
          id="review-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          rows={3}
          placeholder="Lo mejor, lo peor, lo que no quieres olvidar…"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          disabled={pending || rating === null}
          onClick={() =>
            startTransition(async () => {
              if (rating === null) return;
              const r = await saveReview(planId, { rating, tags, note });
              setStatus(
                r.ok
                  ? { ok: true, message: "Guardado en tu diario" }
                  : { ok: false, message: r.message },
              );
            })
          }
        >
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
          {initial ? "Guardar cambios" : "Guardar en mi diario"}
        </Button>
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <Lock className="size-3.5" aria-hidden />
          Solo lo ves tú
        </span>
      </div>
      {status ? (
        <p
          role={status.ok ? "status" : "alert"}
          className={cn("text-sm font-medium", status.ok ? "text-going" : "text-destructive")}
        >
          {status.message}
        </p>
      ) : null}
    </section>
  );
}
