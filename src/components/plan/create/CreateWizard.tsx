"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useActionState, useState } from "react";

import { TachoSays } from "@/components/tacho/TachoSays";
import type { TachoPose } from "@/components/tacho/poses";
import type { Guest } from "@/lib/plans/names";
import { ActionBar } from "@/components/layout/ActionBar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatPlanDate, resolveWhen } from "@/lib/dates";
import { PLAN_TEMPLATES, getTemplate } from "@/lib/plans/templates";
import { cn } from "@/lib/utils";
import { createPlan, type CreatePlanState } from "@/server/plan-actions";
import type { KnownPerson } from "@/server/plans";

import { Chip } from "./Chip";
import { draftWithCrew, WHEN_OPTIONS, type PlanDraft } from "./draft";
import { HiddenFields } from "./HiddenFields";
import { CapacityPicker } from "@/components/plan/CapacityPicker";

import { PeoplePicker, type CrewOption } from "./PeoplePicker";
import { CreateSubmit } from "./SubmitButton";
import { DateField, TimeField } from "./WhenFields";

export type WizardLines = {
  what: string;
  title: string;
  when: string;
  time: string;
  who: string;
  ready: string;
};

type Step = "what" | "title" | "when" | "time" | "who" | "ready";

const POSE: Record<Step, TachoPose> = {
  what: "saluda",
  title: "piensa",
  when: "piensa",
  time: "contento",
  who: "contento",
  ready: "celebra",
};

/** "Monta un plan con Tacho": una pregunta por pantalla, determinista (PLAN.md §6.1). */
export function CreateWizard({
  known,
  lines,
  today,
  crews = [],
  initialCrewId,
  initialDate,
  pastGuests = [],
  initialMemberId,
}: {
  known: KnownPerson[];
  lines: WizardLines;
  today: string;
  crews?: CrewOption[];
  initialCrewId?: string;
  initialDate?: string;
  pastGuests?: Guest[];
  initialMemberId?: string;
}) {
  const [draft, setDraft] = useState<PlanDraft>(() =>
    draftWithCrew(crews, initialCrewId, initialMemberId, initialDate),
  );
  const [history, setHistory] = useState<Step[]>(["what"]);
  const [state, action] = useActionState<CreatePlanState, FormData>(createPlan, { status: "idle" });
  const step = history[history.length - 1];
  const set = (patch: Partial<PlanDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const go = (next: Step) => setHistory((h) => [...h, next]);
  const back = () => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h));
  const template = getTemplate(draft.templateKey);

  const preview =
    draft.when === "undecided"
      ? null
      : resolveWhen({ shortcut: draft.when, date: draft.date, time: draft.time || null });

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <HiddenFields draft={draft} mode="wizard" />

      <TachoSays pose={POSE[step]} size="md" layout="inline" key={step}>
        {lines[step]}
      </TachoSays>

      <div className="min-h-48">
        {step === "what" ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PLAN_TEMPLATES.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  set({
                    templateKey: t.key,
                    when:
                      draft.when === "date" && draft.date
                        ? draft.when
                        : (t.defaultWhen ?? draft.when),
                  });
                  go("title");
                }}
                className={cn(
                  "flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-2xl border bg-card p-3 text-sm font-semibold transition-colors outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  draft.templateKey === t.key && "border-primary",
                )}
              >
                <span className="text-3xl" aria-hidden>
                  {t.emoji}
                </span>
                {t.name}
              </button>
            ))}
          </div>
        ) : null}

        {step === "title" ? (
          <div className="flex flex-col gap-3">
            {template.titleSuggestions.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {template.titleSuggestions.map((s) => (
                  <Chip
                    key={s}
                    selected={draft.title === s}
                    onClick={() => {
                      set({ title: s });
                      if (!s.endsWith("…")) go("when");
                    }}
                  >
                    {s}
                  </Chip>
                ))}
              </div>
            ) : null}
            <Input
              aria-label="Título del plan"
              value={draft.title}
              maxLength={80}
              placeholder="O escribe el tuyo"
              onChange={(e) => set({ title: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (draft.title.trim()) go("when");
                }
              }}
            />
          </div>
        ) : null}

        {step === "when" ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2">
              {WHEN_OPTIONS.map((o) => (
                <Chip
                  key={o.value}
                  selected={draft.when === o.value}
                  onClick={() => {
                    set({ when: o.value });
                    if (o.value === "undecided") go("who");
                    else if (o.value !== "date") go("time");
                  }}
                >
                  {o.label}
                </Chip>
              ))}
            </div>
            {draft.when === "date" ? (
              <DateField value={draft.date} min={today} onChange={(date) => set({ date })} />
            ) : null}
          </div>
        ) : null}

        {step === "time" ? (
          <TimeField value={draft.time} onChange={(time) => set({ time })} />
        ) : null}

        {step === "who" ? (
          <div className="flex flex-col gap-5">
            {draft.templateKey === "sport" ? (
              <CapacityPicker value={draft.capacity} onChange={(capacity) => set({ capacity })} />
            ) : null}
            <PeoplePicker
              known={known}
              pastGuests={pastGuests}
              crews={crews}
              crewId={draft.crewId}
              members={draft.members}
              guests={draft.guests}
              onChange={(people) => set(people)}
            />
          </div>
        ) : null}

        {step === "ready" ? (
          <dl className="grid gap-3 rounded-2xl border bg-card p-4 text-sm">
            <div className="flex gap-3">
              <dt className="w-16 shrink-0 text-muted-foreground">Qué</dt>
              <dd className="font-semibold">
                {template.emoji} {draft.title}
              </dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-16 shrink-0 text-muted-foreground">Cuándo</dt>
              <dd className="font-semibold">
                {preview
                  ? formatPlanDate(preview.startsAt, { allDay: preview.allDay })
                  : "Fecha por decidir"}
              </dd>
            </div>
            <div className="flex gap-3">
              <dt className="w-16 shrink-0 text-muted-foreground">Quién</dt>
              <dd className="font-semibold">
                {[
                  ...known.filter((k) => draft.members.includes(k.id)).map((k) => k.name),
                  ...draft.guests.map((g) => g.name),
                ].join(", ") || "Tú, de momento"}
              </dd>
            </div>
          </dl>
        ) : null}
      </div>

      {state.status === "error" ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      ) : null}

      <ActionBar className="items-center">
        {history.length > 1 ? (
          <Button type="button" variant="ghost" size="lg" onClick={back}>
            <ArrowLeft aria-hidden />
            Atrás
          </Button>
        ) : null}
        <div className="ml-auto w-full max-w-60">
          {step === "ready" ? (
            <CreateSubmit />
          ) : step === "title" ? (
            <NextButton disabled={!draft.title.trim()} onClick={() => go("when")} />
          ) : step === "when" && draft.when === "date" ? (
            <NextButton disabled={!draft.date} onClick={() => go("time")} />
          ) : step === "time" ? (
            <NextButton label={draft.time ? "Siguiente" : "Sin hora"} onClick={() => go("who")} />
          ) : step === "who" ? (
            <NextButton
              label={draft.members.length + draft.guests.length ? "Siguiente" : "Ya invitaré luego"}
              onClick={() => go("ready")}
            />
          ) : null}
        </div>
      </ActionBar>
    </form>
  );
}

function NextButton({
  onClick,
  disabled,
  label = "Siguiente",
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <Button
      type="button"
      size="lg"
      className="w-full text-base"
      disabled={disabled}
      onClick={onClick}
    >
      {label}
      <ArrowRight aria-hidden />
    </Button>
  );
}
