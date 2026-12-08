"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { joinCrew } from "@/server/crew-actions";

export function JoinCrewButton({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <Button
        size="lg"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            setError(null);
            const r = await joinCrew(token);
            if (r && !r.ok) setError(r.message);
          })
        }
      >
        {pending ? "Uniéndote…" : "Unirme a la cuadrilla"}
      </Button>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
