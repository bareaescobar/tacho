"use client";

import { useOptimistic, useTransition } from "react";
import { toast } from "sonner";

import { setCrewPlanton } from "@/server/crew-actions";

/** Activar o quitar el «Premio Plantón» de una cuadrilla (admin). */
export function PlantonToggle({ crewId, enabled }: { crewId: string; enabled: boolean }) {
  const [on, setOn] = useOptimistic(enabled);
  const [pending, start] = useTransition();
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
      <span>🏆 Premio Plantón (en broma)</span>
      <input
        type="checkbox"
        className="size-5 accent-primary"
        checked={on}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          start(async () => {
            setOn(next);
            const r = await setCrewPlanton(crewId, next);
            if (!r.ok) toast.error("Ojú, algo ha fallado. ¿Lo intentamos otra vez?");
          });
        }}
      />
    </label>
  );
}
