"use client";

import { Loader2 } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { setModuleInstalled } from "@/server/module-actions";

export function ModuleToggle({
  planId,
  moduleKey,
  name,
  installed,
}: {
  planId: string;
  moduleKey: string;
  name: string;
  installed: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        type="button"
        variant={installed ? "outline" : "default"}
        disabled={pending}
        aria-label={`${installed ? "Quitar" : "Añadir"} ${name}`}
        onClick={() =>
          startTransition(async () => {
            const r = await setModuleInstalled(planId, moduleKey, !installed);
            setError(r.ok ? null : r.message);
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
        {installed ? "Quitar" : "Añadir"}
      </Button>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
