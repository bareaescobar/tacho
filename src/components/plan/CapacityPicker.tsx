"use client";

import { useId } from "react";

import { Chip } from "@/components/plan/create/Chip";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CAPACITY_PRESETS, MAX_CAPACITY, MIN_CAPACITY } from "@/lib/sport";

/** Plazas del partido: atajos por deporte, número o "Sin límite". */
export function CapacityPicker({
  value,
  onChange,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Plazas</Label>
      <div className="flex flex-wrap gap-2">
        <Chip selected={value === null} onClick={() => onChange(null)}>
          Sin límite
        </Chip>
        {CAPACITY_PRESETS.map((p) => (
          <Chip key={p.label} selected={value === p.value} onClick={() => onChange(p.value)}>
            {p.label} · {p.value}
          </Chip>
        ))}
      </div>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={MIN_CAPACITY}
        max={MAX_CAPACITY}
        className="w-28"
        value={value ?? ""}
        placeholder="—"
        onChange={(e) => {
          const n = Number.parseInt(e.target.value, 10);
          onChange(Number.isFinite(n) ? Math.min(MAX_CAPACITY, Math.max(1, n)) : null);
        }}
      />
      <p className="text-xs text-muted-foreground">
        Si se llena, los siguientes entran de suplentes y suben solos si alguien se cae.
      </p>
    </div>
  );
}
