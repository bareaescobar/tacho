"use client";

import { CalendarDays, ListChecks, Loader2, MapPin, Plus, X } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { ActionBar } from "@/components/layout/ActionBar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { POLL_MAX_OPTIONS, type PollKind } from "@/lib/polls";
import { cn } from "@/lib/utils";
import { createPoll, type CreatePollState } from "@/server/poll-actions";

type Row = { key: number; date: string; time: string };
let nextKey = 0;
const newRow = (date = "", time = ""): Row => ({ key: nextKey++, date, time });

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full text-base" disabled={pending}>
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      Abrir votación
    </Button>
  );
}

export function CreatePollForm({
  planId,
  initialKind,
  places,
  openKinds,
  defaultTime,
}: {
  planId: string;
  initialKind: PollKind;
  places: { id: string; name: string; address: string | null }[];
  /** Tipos con una votación ya abierta (fecha y sitio, una a la vez). */
  openKinds: PollKind[];
  defaultTime: string;
}) {
  const [state, action] = useActionState<CreatePollState, FormData>(createPoll, {
    status: "idle",
  });
  const [kind, setKind] = useState<PollKind>(initialKind);
  const [dates, setDates] = useState<Row[]>(() => [
    newRow("", defaultTime),
    newRow("", defaultTime),
  ]);
  const [labels, setLabels] = useState<{ key: number; value: string }[]>(() => [
    { key: nextKey++, value: "" },
    { key: nextKey++, value: "" },
  ]);
  const blocked = openKinds.includes(kind);

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="planId" value={planId} />
      <input type="hidden" name="kind" value={kind} />

      <Segmented
        label="Qué se vota"
        value={kind}
        onChange={setKind}
        options={[
          { value: "date", label: "Fecha", icon: <CalendarDays className="size-4" aria-hidden /> },
          { value: "place", label: "Sitio", icon: <MapPin className="size-4" aria-hidden /> },
          { value: "generic", label: "Otra", icon: <ListChecks className="size-4" aria-hidden /> },
        ]}
      />

      {blocked ? (
        <p className="rounded-2xl border border-maybe/50 bg-maybe/10 p-4 text-sm">
          Ya hay una votación de {kind === "date" ? "fecha" : "sitio"} abierta.{" "}
          <Link href={`/plan/${planId}#votaciones`} className="font-semibold underline">
            Ciérrala
          </Link>{" "}
          antes de abrir otra.
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="poll-question">
          Pregunta{" "}
          {kind === "generic" ? null : (
            <span className="font-normal text-muted-foreground">(opcional)</span>
          )}
        </Label>
        <Input
          id="poll-question"
          name="question"
          maxLength={120}
          required={kind === "generic"}
          placeholder={
            kind === "date"
              ? "¿Qué día os viene bien?"
              : kind === "place"
                ? "¿Dónde quedamos?"
                : "¿Pizza o sushi?"
          }
        />
      </div>

      {kind === "date" ? (
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="mb-3 text-sm font-semibold">Fechas posibles</legend>
          {dates.map((row, i) => (
            <div key={row.key} className="flex items-end gap-2">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <Label htmlFor={`date-${row.key}`} className="sr-only">
                  Fecha {i + 1}
                </Label>
                <Input
                  id={`date-${row.key}`}
                  type="date"
                  name="date"
                  value={row.date}
                  onChange={(e) =>
                    setDates((d) =>
                      d.map((r) => (r.key === row.key ? { ...r, date: e.target.value } : r)),
                    )
                  }
                />
              </div>
              <div className="flex w-28 flex-col gap-1">
                <Label htmlFor={`time-${row.key}`} className="sr-only">
                  Hora {i + 1} (opcional)
                </Label>
                <Input
                  id={`time-${row.key}`}
                  type="time"
                  name="time"
                  value={row.time}
                  onChange={(e) =>
                    setDates((d) =>
                      d.map((r) => (r.key === row.key ? { ...r, time: e.target.value } : r)),
                    )
                  }
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                aria-label={`Quitar fecha ${i + 1}`}
                disabled={dates.length <= 2}
                onClick={() => setDates((d) => d.filter((r) => r.key !== row.key))}
              >
                <X aria-hidden />
              </Button>
            </div>
          ))}
          <p className="text-xs text-muted-foreground">Sin hora, la opción es para todo el día.</p>
          {dates.length < POLL_MAX_OPTIONS ? (
            <Button
              type="button"
              variant="outline"
              className="w-fit"
              onClick={() => setDates((d) => [...d, newRow("", d.at(-1)?.time ?? defaultTime)])}
            >
              <Plus aria-hidden />
              Añadir otra fecha
            </Button>
          ) : null}
        </fieldset>
      ) : null}

      {kind === "place" ? (
        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="mb-3 text-sm font-semibold">Sitios propuestos</legend>
          {places.length < 2 ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-dashed p-4 text-sm">
              <p>Para votar sitio hacen falta al menos dos. Ahora hay {places.length}.</p>
              <Button asChild variant="outline" className="w-fit">
                <Link href={`/plan/${planId}/lugar`}>
                  <Plus aria-hidden />
                  Proponer sitio
                </Link>
              </Button>
            </div>
          ) : (
            places.map((p) => (
              <label
                key={p.id}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-xl border p-3 has-checked:border-primary has-checked:bg-primary/5",
                )}
              >
                <input
                  type="checkbox"
                  name="place"
                  value={p.id}
                  defaultChecked
                  className="size-5 accent-primary"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="font-semibold">{p.name}</span>
                  {p.address ? (
                    <span className="truncate text-xs text-muted-foreground">{p.address}</span>
                  ) : null}
                </span>
              </label>
            ))
          )}
        </fieldset>
      ) : null}

      {kind === "generic" ? (
        <fieldset className="flex min-w-0 flex-col gap-3">
          <legend className="mb-3 text-sm font-semibold">Opciones</legend>
          {labels.map((row, i) => (
            <div key={row.key} className="flex items-center gap-2">
              <Label htmlFor={`label-${row.key}`} className="sr-only">
                Opción {i + 1}
              </Label>
              <Input
                id={`label-${row.key}`}
                name="label"
                maxLength={80}
                placeholder={`Opción ${i + 1}`}
                value={row.value}
                onChange={(e) =>
                  setLabels((l) =>
                    l.map((r) => (r.key === row.key ? { ...r, value: e.target.value } : r)),
                  )
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-lg"
                aria-label={`Quitar opción ${i + 1}`}
                disabled={labels.length <= 2}
                onClick={() => setLabels((l) => l.filter((r) => r.key !== row.key))}
              >
                <X aria-hidden />
              </Button>
            </div>
          ))}
          {labels.length < POLL_MAX_OPTIONS ? (
            <Button
              type="button"
              variant="outline"
              className="w-fit"
              onClick={() => setLabels((l) => [...l, { key: nextKey++, value: "" }])}
            >
              <Plus aria-hidden />
              Añadir opción
            </Button>
          ) : null}
        </fieldset>
      ) : null}

      {state.status === "error" ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      ) : null}

      {blocked || (kind === "place" && places.length < 2) ? null : (
        <ActionBar>
          <Submit />
        </ActionBar>
      )}
    </form>
  );
}
