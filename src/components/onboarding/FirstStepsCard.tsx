"use client";

import { Check, ChevronRight, X } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore, type ReactNode } from "react";

import { Tacho } from "@/components/tacho/Tacho";
import { Button } from "@/components/ui/button";
import { firstSteps, firstStepsDone } from "@/lib/onboarding/first-steps";
import { cn } from "@/lib/utils";

const DISMISS_KEY = "tacho:first-steps-dismissed";
const noop = () => () => {};

function readDevice(): string {
  try {
    const dismissed = !!localStorage.getItem(DISMISS_KEY);
    const pushOn = "Notification" in window && Notification.permission === "granted";
    return `${dismissed ? 1 : 0}${pushOn ? 1 : 0}`;
  } catch {
    return "10";
  }
}

/**
 * Primeros pasos en Inicio: se va sola cuando está todo hecho o la cierras.
 * Mientras se ve, sustituye a `fallback` (el aviso de activar avisos).
 */
export function FirstStepsCard({
  myPlanId,
  invited,
  line,
  fallback = null,
}: {
  myPlanId: string | null;
  invited: boolean;
  line: string;
  fallback?: ReactNode;
}) {
  const device = useSyncExternalStore(noop, readDevice, () => "1-");
  const [closed, setClosed] = useState(false);
  if (closed || device[0] === "1") return fallback;

  const steps = firstSteps({ myPlanId, invited, pushOn: device[1] === "1" });
  const done = firstStepsDone(steps);
  if (done === steps.length) return fallback;

  return (
    <aside
      aria-label="Primeros pasos"
      className="relative flex flex-col gap-3 rounded-3xl border bg-linear-to-br from-primary/10 via-card to-azulejo/10 p-4 text-card-foreground motion-safe:animate-rise"
    >
      <div className="flex items-center gap-3 pr-8">
        <span className="motion-safe:animate-float">
          <Tacho pose="saluda" size="sm" decorative />
        </span>
        <div className="flex-1">
          <p className="font-semibold text-balance">{line}</p>
          <p className="text-xs text-muted-foreground">
            {done} de {steps.length} hechos
          </p>
        </div>
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-muted"
        role="progressbar"
        aria-label="Progreso"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={done}
      >
        <div
          className="h-full rounded-full bg-primary transition-all duration-700"
          style={{ width: `${(done / steps.length) * 100}%` }}
        />
      </div>
      <ol className="flex flex-col gap-1">
        {steps.map((s, i) => (
          <li key={s.key}>
            <Link
              href={s.href}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-2 py-1.5 transition-colors hover:bg-accent",
                s.done && "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-bold",
                  s.done ? "border-going bg-going text-going-foreground" : "bg-background",
                )}
                aria-hidden
              >
                {s.done ? <Check className="size-4" /> : i + 1}
              </span>
              <span className={cn("flex-1 text-sm font-medium", s.done && "line-through")}>
                {s.label}
                {s.done ? <span className="sr-only"> (hecho)</span> : null}
              </span>
              {s.done ? null : (
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
              )}
            </Link>
          </li>
        ))}
      </ol>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-3 right-3"
        aria-label="Cerrar primeros pasos"
        onClick={() => {
          localStorage.setItem(DISMISS_KEY, "1");
          setClosed(true);
        }}
      >
        <X aria-hidden />
      </Button>
    </aside>
  );
}
