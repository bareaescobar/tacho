"use client";

import { useState, useTransition } from "react";

import { Chip } from "@/components/plan/create/Chip";
import { GOAL_OPTIONS } from "@/lib/people";
import { setPersonGoal } from "@/server/people-actions";

/** "Quiero ver a X…": frecuencia deseada, privada. */
export function GoalPicker({
  personId,
  name,
  value,
}: {
  personId: string;
  name: string;
  value: number | null;
}) {
  const [current, setCurrent] = useState(value);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function choose(days: number | null) {
    const previous = current;
    setCurrent(days);
    setError(null);
    startTransition(async () => {
      const r = await setPersonGoal(personId, days);
      if (!r.ok) {
        setCurrent(previous);
        setError(r.message);
      }
    });
  }

  return (
    <fieldset className="flex flex-col gap-2" disabled={pending}>
      <legend className="mb-2 text-sm font-semibold">Quiero ver a {name}…</legend>
      <div className="flex flex-wrap gap-2">
        <Chip selected={current === null} onClick={() => choose(null)}>
          Sin objetivo
        </Chip>
        {GOAL_OPTIONS.map((o) => (
          <Chip key={o.days} selected={current === o.days} onClick={() => choose(o.days)}>
            {o.label}
          </Chip>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Solo lo ves tú. Si pasa el tiempo sin quedar, Tacho te lo recuerda con cariño.
      </p>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
