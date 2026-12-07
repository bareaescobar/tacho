"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updatePlan, type UpdatePlanState } from "@/server/plan-actions";

import type { WhenChoice } from "./create/draft";
import { DateField, TimeField, WhenChips } from "./create/WhenFields";

function Save() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="flex-1 text-base" disabled={pending}>
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      Guardar cambios
    </Button>
  );
}

export function EditPlanForm({
  planId,
  defaults,
  today,
}: {
  planId: string;
  defaults: { title: string; when: WhenChoice; date: string; time: string };
  today: string;
}) {
  const [state, action] = useActionState<UpdatePlanState, FormData>(updatePlan, { status: "idle" });
  const [title, setTitle] = useState(defaults.title);
  const [when, setWhen] = useState({
    when: defaults.when,
    date: defaults.date,
    time: defaults.time,
  });
  const error = state.status === "error" ? state : null;

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="planId" value={planId} />
      <input type="hidden" name="when" value={when.when} />
      {when.when === "date" ? <input type="hidden" name="date" value={when.date} /> : null}
      {when.when !== "undecided" && when.time ? (
        <input type="hidden" name="time" value={when.time} />
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="edit-title">Título</Label>
        <Input
          id="edit-title"
          name="title"
          value={title}
          maxLength={80}
          onChange={(e) => setTitle(e.target.value)}
          aria-invalid={error?.field === "title" || undefined}
        />
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold">Cuándo</p>
        <WhenChips value={when} onChange={setWhen} />
        {when.when === "date" ? (
          <DateField
            value={when.date}
            min={today}
            onChange={(date) => setWhen((w) => ({ ...w, date }))}
          />
        ) : null}
        {when.when !== "undecided" ? (
          <TimeField
            value={when.time}
            withSuggestions={false}
            onChange={(time) => setWhen((w) => ({ ...w, time }))}
          />
        ) : null}
      </div>

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error.message}
        </p>
      ) : null}

      <div className="flex gap-3">
        <Button asChild variant="outline" size="lg">
          <Link href={`/plan/${planId}`}>Volver</Link>
        </Button>
        <Save />
      </div>
    </form>
  );
}
