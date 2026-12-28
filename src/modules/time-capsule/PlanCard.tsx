"use client";

import { Hourglass, Loader2, Lock } from "lucide-react";
import { useState, useTransition } from "react";

import { useTachoToast } from "@/components/feedback/useTachoToast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { capsulePresets, capsuleState } from "@/lib/capsule";

import type { ModulePerson } from "../shared/types";
import { saveCapsuleMessage, setCapsuleDate } from "./actions";
import type { CapsuleView } from "./data";

const longDate = (iso: string) =>
  new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Madrid",
  }).format(new Date(iso));

export function TimeCapsuleCard({
  planId,
  capsule,
  people,
  canEdit,
  isOrganizer,
}: {
  planId: string;
  capsule: CapsuleView;
  people: ModulePerson[];
  canEdit: boolean;
  isOrganizer: boolean;
}) {
  const toast = useTachoToast();
  const state = capsuleState(capsule.openAt);
  const [body, setBody] = useState(capsule.mine ?? "");
  const [date, setDate] = useState(capsule.openAt?.slice(0, 10) ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const me = people.find((p) => p.isMe)?.id ?? null;
  const name = (id: string) =>
    id === me ? "Tú" : (people.find((p) => p.id === id)?.name ?? "Alguien");
  const run = (fn: () => Promise<{ ok: boolean; message?: string }>) =>
    startTransition(async () => {
      const r = await fn();
      setError(r.ok ? null : (r.message ?? null));
      if (r.ok) toast("savedToast");
    });

  return (
    <section
      id="capsula"
      aria-labelledby="capsule-title"
      className="flex scroll-mt-24 flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Hourglass className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="capsule-title" className="font-semibold">
            Cápsula del tiempo
          </h3>
          <p className="text-sm text-muted-foreground" data-testid="capsule-status">
            {state === "open"
              ? `Abierta el ${longDate(capsule.openAt!)} 🎉`
              : state === "sealed"
                ? `🔒 Se abre el ${longDate(capsule.openAt!)} · ${capsule.count} ${capsule.count === 1 ? "mensaje" : "mensajes"}`
                : "Falta elegir cuándo se abre"}
          </p>
        </div>
      </header>

      {state === "open" ? (
        capsule.messages?.length ? (
          <ul className="flex flex-col gap-2" aria-label="Mensajes de la cápsula">
            {capsule.messages.map((m) => (
              <li
                key={m.participantId}
                className="rounded-xl bg-maybe/15 p-3 motion-safe:animate-rise"
              >
                <p className="text-xs font-semibold text-muted-foreground">
                  {name(m.participantId)}
                </p>
                <p className="whitespace-pre-line">{m.body}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">Nadie dejó mensaje. ¡Otra vez será!</p>
        )
      ) : (
        <>
          {isOrganizer && canEdit ? (
            <form
              aria-label="Cuándo se abre"
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => setCapsuleDate(planId, date));
              }}
            >
              <Label htmlFor="capsule-date">¿Cuándo se abre?</Label>
              <div className="flex flex-wrap gap-2">
                {capsulePresets().map((p) => (
                  <Button
                    key={p.label}
                    type="button"
                    size="sm"
                    variant={date === p.date ? "default" : "outline"}
                    onClick={() => setDate(p.date)}
                  >
                    {p.label}
                  </Button>
                ))}
              </div>
              <div className="flex gap-2">
                <Input
                  id="capsule-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-auto"
                />
                <Button type="submit" variant="secondary" disabled={pending || !date}>
                  Guardar fecha
                </Button>
              </div>
            </form>
          ) : null}

          {canEdit && me ? (
            <form
              aria-label="Mi mensaje para la cápsula"
              className="flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                run(() => saveCapsuleMessage(planId, body));
              }}
            >
              <Label htmlFor="capsule-body" className="flex items-center gap-1">
                <Lock className="size-3.5" aria-hidden /> Mi mensaje (nadie lo lee hasta ese día)
              </Label>
              <Textarea
                id="capsule-body"
                rows={3}
                value={body}
                maxLength={1000}
                placeholder="Querido yo del futuro: ¿seguimos quedando los jueves?"
                onChange={(e) => setBody(e.target.value)}
              />
              <Button
                type="submit"
                variant="outline"
                className="w-fit"
                disabled={pending || body.trim() === (capsule.mine ?? "")}
              >
                {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
                Guardar en la cápsula
              </Button>
            </form>
          ) : null}
        </>
      )}
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
