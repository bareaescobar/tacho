"use client";

import { ArrowRight, Pencil } from "lucide-react";
import { useActionState, useState } from "react";

import { ActionBar } from "@/components/layout/ActionBar";
import { PageHeader } from "@/components/layout/PageHeader";
import { CapacityPicker } from "@/components/plan/CapacityPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inferTemplate } from "@/lib/plans/infer";
import type { Guest } from "@/lib/plans/names";
import { PLAN_TEMPLATES, getTemplate } from "@/lib/plans/templates";
import { createPlan, type CreatePlanState } from "@/server/plan-actions";
import type { KnownPerson } from "@/server/plans";

import { Chip } from "./Chip";
import { draftWithCrew, type PlanDraft } from "./draft";
import { HiddenFields } from "./HiddenFields";
import { PeoplePicker, type CrewOption } from "./PeoplePicker";
import { CreateSubmit } from "./SubmitButton";
import { DateField, TimeField, WhenChips } from "./WhenFields";

/**
 * Crear plan en dos pasos (PLAN.md §6.1): primero qué; luego cuándo, dónde y
 * quién en una sola pantalla, con el título ya arriba. Todo salvo el título es
 * opcional y «Crear ya» está siempre a mano.
 */
export function CreatePlanFlow({
  known,
  today,
  crews = [],
  initialCrewId,
  initialDate,
  pastGuests = [],
  initialMemberId,
  repeat,
  tacho,
}: {
  known: KnownPerson[];
  today: string;
  crews?: CrewOption[];
  initialCrewId?: string;
  initialDate?: string;
  pastGuests?: Guest[];
  initialMemberId?: string;
  /** «Repetir plan»: borrador y sitio copiados de uno anterior, sin fecha. */
  repeat?: { draft: PlanDraft; place: { name: string; address: string } };
  tacho: { what: string; rest: string };
}) {
  const [draft, setDraft] = useState<PlanDraft>(() => {
    if (repeat) return repeat.draft;
    const base = draftWithCrew(crews, initialCrewId, initialMemberId, initialDate);
    // Sin tipo elegido, la fecha queda por decidir hasta que el usuario la toque.
    return initialDate ? base : { ...base, when: "undecided" };
  });
  /** Tipo elegido a mano (si no, se deduce del título). */
  const [chosen, setChosen] = useState(!!repeat);
  const [step, setStep] = useState<"what" | "rest">("what");
  const [place, setPlace] = useState(repeat?.place ?? { name: "", address: "" });
  const [state, action] = useActionState<CreatePlanState, FormData>(createPlan, { status: "idle" });
  const set = (patch: Partial<PlanDraft>) => setDraft((d) => ({ ...d, ...patch }));

  const templateKey = chosen ? draft.templateKey : (inferTemplate(draft.title) ?? "quick");
  const template = getTemplate(templateKey);
  const effective = { ...draft, templateKey };
  const hasTitle = draft.title.trim().length > 0;
  const error = state.status === "error" ? state : null;
  // Si el error es del título, se vuelve a ese paso.
  const showWhat = step === "what" || error?.field === "title";

  return (
    <div className="mx-auto w-full max-w-xl">
      <PageHeader
        back={{ href: "/", label: "a Planes" }}
        title={showWhat ? "Nuevo plan" : `${template.emoji} ${draft.title.trim()}`}
        tacho={showWhat ? tacho.what : tacho.rest}
        action={
          showWhat ? null : (
            <Button variant="ghost" size="sm" onClick={() => setStep("what")}>
              <Pencil aria-hidden />
              Cambiar
            </Button>
          )
        }
      />
      <form
        action={action}
        className="flex flex-col gap-6 rounded-3xl border bg-card/60 p-4 md:p-6"
        noValidate
      >
        <HiddenFields draft={effective} mode="quick" />
        <input type="hidden" name="placeName" value={place.name} />
        <input type="hidden" name="placeAddress" value={place.address} />

        {showWhat ? (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="plan-title" className="text-base">
                Qué
              </Label>
              <Input
                id="plan-title"
                value={draft.title}
                maxLength={80}
                autoFocus
                placeholder="Cañas, cena, pádel, cumple de Ana…"
                className="h-12 text-base"
                onChange={(e) => set({ title: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (hasTitle) setStep("rest");
                  }
                }}
                aria-invalid={error?.field === "title" || undefined}
                aria-describedby={error?.field === "title" ? "create-error" : undefined}
              />
            </div>
            <fieldset className="flex min-w-0 flex-col gap-2">
              <legend className="mb-2 text-sm text-muted-foreground">
                O elige un tipo{chosen ? "" : " (lo adivino por el título)"}
              </legend>
              <div className="flex flex-wrap gap-2">
                {PLAN_TEMPLATES.map((t) => (
                  <Chip
                    key={t.key}
                    selected={templateKey === t.key && (chosen || hasTitle)}
                    onClick={() => {
                      setChosen(true);
                      set({
                        templateKey: t.key,
                        when:
                          draft.when === "undecided" && t.defaultWhen ? t.defaultWhen : draft.when,
                      });
                    }}
                  >
                    <span aria-hidden>{t.emoji}</span>
                    {t.name}
                  </Chip>
                ))}
              </div>
              {chosen && template.titleSuggestions.length > 0 ? (
                <div className="flex flex-wrap gap-2 pt-1">
                  {template.titleSuggestions.map((s) => (
                    <Chip
                      key={s}
                      selected={draft.title === s}
                      onClick={() => set({ title: s })}
                      className="border-dashed"
                    >
                      {s}
                    </Chip>
                  ))}
                </div>
              ) : null}
            </fieldset>
          </>
        ) : (
          <>
            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-base font-bold">Cuándo</legend>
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
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-base font-bold">
                Dónde <span className="font-normal text-muted-foreground">(opcional)</span>
              </legend>
              <div className="flex flex-col gap-2">
                <Label htmlFor="plan-place">Sitio</Label>
                <Input
                  id="plan-place"
                  value={place.name}
                  maxLength={120}
                  placeholder="Bar Las Columnas, casa de Ana…"
                  onChange={(e) => setPlace((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              {place.name.trim() ? (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="plan-address">
                    Dirección <span className="font-normal text-muted-foreground">(opcional)</span>
                  </Label>
                  <Input
                    id="plan-address"
                    value={place.address}
                    maxLength={300}
                    placeholder="Calle Betis 12, Sevilla"
                    onChange={(e) => setPlace((p) => ({ ...p, address: e.target.value }))}
                  />
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Si aún no lo sabéis, déjalo: luego se puede votar.
                </p>
              )}
            </fieldset>

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-3 text-base font-bold">Quién</legend>
              {templateKey === "sport" ? (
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
            </fieldset>
          </>
        )}

        {error ? (
          <p id="create-error" role="alert" className="text-sm font-medium text-destructive">
            {error.message}
          </p>
        ) : null}

        <ActionBar>
          {showWhat ? (
            <>
              <div className="flex-1">
                <CreateSubmit label="Crear ya" variant="outline" disabled={!hasTitle} />
              </div>
              <Button
                type="button"
                size="lg"
                className="flex-1 text-base"
                disabled={!hasTitle}
                onClick={() => setStep("rest")}
              >
                Siguiente
                <ArrowRight aria-hidden />
              </Button>
            </>
          ) : (
            <CreateSubmit />
          )}
        </ActionBar>
      </form>
    </div>
  );
}
