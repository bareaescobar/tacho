"use client";

import { useActionState, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PLAN_TEMPLATES, getTemplate } from "@/lib/plans/templates";
import { createPlan, type CreatePlanState } from "@/server/plan-actions";
import type { KnownPerson } from "@/server/plans";

import { CapacityPicker } from "@/components/plan/CapacityPicker";

import { Chip } from "./Chip";
import { draftWithCrew, type PlanDraft } from "./draft";
import { HiddenFields } from "./HiddenFields";
import { PeoplePicker, type CrewOption } from "./PeoplePicker";
import type { Guest } from "@/lib/plans/names";
import { ActionBar } from "@/components/layout/ActionBar";

import { CreateSubmit } from "./SubmitButton";
import { DateField, TimeField, WhenChips } from "./WhenFields";

/** Modo rápido: una sola pantalla, todo opcional salvo el título (PLAN.md §6.1). */
export function QuickCreateForm({
  known,
  today,
  crews = [],
  initialCrewId,
  initialDate,
  pastGuests = [],
  initialMemberId,
}: {
  known: KnownPerson[];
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
  const [state, action] = useActionState<CreatePlanState, FormData>(createPlan, { status: "idle" });
  const template = getTemplate(draft.templateKey);
  const set = (patch: Partial<PlanDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const error = state.status === "error" ? state : null;

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <HiddenFields draft={draft} mode="quick" />

      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">Tipo de plan</legend>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 md:flex-wrap">
          {PLAN_TEMPLATES.map((t) => (
            <Chip
              key={t.key}
              selected={draft.templateKey === t.key}
              className="shrink-0"
              onClick={() =>
                set({
                  templateKey: t.key,
                  when: draft.when === "undecided" && t.defaultWhen ? t.defaultWhen : draft.when,
                })
              }
            >
              <span aria-hidden>{t.emoji}</span>
              {t.name}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="plan-title">Qué</Label>
        <Input
          id="plan-title"
          value={draft.title}
          maxLength={80}
          placeholder={template.titleSuggestions[0] ?? "Nombre del plan"}
          onChange={(e) => set({ title: e.target.value })}
          aria-invalid={error?.field === "title" || undefined}
          aria-describedby={error?.field === "title" ? "create-error" : undefined}
        />
        {template.titleSuggestions.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {template.titleSuggestions.map((s) => (
              <Chip key={s} selected={draft.title === s} onClick={() => set({ title: s })}>
                {s}
              </Chip>
            ))}
          </div>
        ) : null}
      </div>

      {draft.templateKey === "sport" ? (
        <CapacityPicker value={draft.capacity} onChange={(capacity) => set({ capacity })} />
      ) : null}

      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold">Cuándo</p>
        <WhenChips value={draft} onChange={(v) => set(v)} />
        {draft.when === "date" ? (
          <DateField value={draft.date} min={today} onChange={(date) => set({ date })} />
        ) : null}
        {draft.when !== "undecided" ? (
          <TimeField
            value={draft.time}
            withSuggestions={false}
            onChange={(time) => set({ time })}
          />
        ) : null}
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-sm font-semibold">Quién</p>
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

      {error ? (
        <p id="create-error" role="alert" className="text-sm font-medium text-destructive">
          {error.message}
        </p>
      ) : null}
      <ActionBar>
        <CreateSubmit />
      </ActionBar>
    </form>
  );
}
