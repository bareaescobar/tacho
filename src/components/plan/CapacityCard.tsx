"use client";

import { MessageCircle } from "lucide-react";
import { useState, useTransition } from "react";

import { CapacityPicker } from "@/components/plan/CapacityPicker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { setPlanCapacity } from "@/server/plan-actions";

/**
 * Cupo del partido: "3/4 · falta uno", aviso por WhatsApp y, para quien
 * organiza, cambiar las plazas.
 */
export function CapacityCard({
  planId,
  max,
  label,
  missing,
  missingMessageUrl,
  canEdit,
}: {
  planId: string;
  max: number | null;
  label: string | null;
  missing: number;
  missingMessageUrl: string | null;
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState<number | null>(max);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-secondary/60 p-3">
      {label ? (
        <p
          className={cn("text-lg font-extrabold", missing > 0 ? "text-primary" : "text-going")}
          aria-label={`Plazas: ${label}`}
        >
          🎾 {label}
        </p>
      ) : (
        <p className="text-sm text-muted-foreground">Sin límite de plazas.</p>
      )}
      {missingMessageUrl && missing > 0 ? (
        <Button asChild>
          <a href={missingMessageUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden />
            Avisar por WhatsApp: {missing === 1 ? "falta uno" : `faltan ${missing}`}
          </a>
        </Button>
      ) : null}
      {canEdit ? (
        editing ? (
          <form
            className="flex flex-col gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setError(null);
              startTransition(async () => {
                const r = await setPlanCapacity(planId, value);
                if (!r.ok) setError(r.message);
                else setEditing(false);
              });
            }}
          >
            <CapacityPicker value={value} onChange={setValue} />
            {error ? (
              <p role="alert" className="text-sm font-medium text-destructive">
                {error}
              </p>
            ) : null}
            <div className="flex gap-2">
              <Button type="submit" disabled={pending}>
                Guardar plazas
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="outline" size="sm" className="w-fit" onClick={() => setEditing(true)}>
            Cambiar plazas
          </Button>
        )
      ) : null}
    </div>
  );
}
