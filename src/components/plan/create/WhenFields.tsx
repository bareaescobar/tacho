"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { Chip } from "./Chip";
import { TIME_SUGGESTIONS, WHEN_OPTIONS, type PlanDraft } from "./draft";

type WhenValue = Pick<PlanDraft, "when" | "date" | "time">;

export function WhenChips({
  value,
  onChange,
}: {
  value: WhenValue;
  onChange: (v: WhenValue) => void;
}) {
  return (
    <div role="group" aria-label="Cuándo" className="flex flex-wrap gap-2">
      {WHEN_OPTIONS.map((o) => (
        <Chip
          key={o.value}
          selected={value.when === o.value}
          onClick={() => onChange({ ...value, when: o.value })}
        >
          {o.label}
        </Chip>
      ))}
    </div>
  );
}

export function DateField({
  value,
  onChange,
  min,
}: {
  value: string;
  onChange: (v: string) => void;
  min: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="plan-date">Fecha</Label>
      <Input
        id="plan-date"
        type="date"
        min={min}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function TimeField({
  value,
  onChange,
  withSuggestions = true,
}: {
  value: string;
  onChange: (v: string) => void;
  withSuggestions?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="plan-time">
        Hora <span className="font-normal text-muted-foreground">(opcional)</span>
      </Label>
      {withSuggestions ? (
        <div className="flex flex-wrap gap-2">
          {TIME_SUGGESTIONS.map((t) => (
            <Chip key={t} selected={value === t} onClick={() => onChange(value === t ? "" : t)}>
              {t}
            </Chip>
          ))}
        </div>
      ) : null}
      <Input
        id="plan-time"
        type="time"
        step={300}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-40"
      />
    </div>
  );
}
