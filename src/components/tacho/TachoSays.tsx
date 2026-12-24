import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { Tacho } from "./Tacho";
import type { TachoPose, TachoSize } from "./poses";

type TachoSaysProps = {
  pose?: TachoPose;
  size?: TachoSize;
  /** El texto ya elegido de `src/content/voice/es.ts`. */
  children: ReactNode;
  /** Contenido extra bajo el bocadillo (p. ej. un botón). */
  action?: ReactNode;
  layout?: "stack" | "inline";
  className?: string;
};

/** Tacho con un bocadillo. Para estados vacíos, errores y momentos clave. */
export function TachoSays({
  pose = "contento",
  size = "lg",
  children,
  action,
  layout = "stack",
  className,
}: TachoSaysProps) {
  const inline = layout === "inline";
  return (
    <div
      className={cn(
        "flex items-center gap-4",
        inline ? "flex-row text-left" : "flex-col text-center",
        className,
      )}
    >
      <span
        className={cn(
          "shrink-0",
          pose === "celebra" ? "motion-safe:animate-wiggle" : "motion-safe:animate-float",
        )}
      >
        <Tacho pose={pose} size={size} decorative />
      </span>
      <div className={cn("flex flex-col gap-4", inline ? "items-start" : "items-center")}>
        <p
          role="status"
          className="relative max-w-xs rounded-2xl border bg-card px-4 py-3 text-base font-medium text-balance text-card-foreground shadow-sm motion-safe:animate-in motion-safe:duration-500 motion-safe:zoom-in-95 motion-safe:fade-in"
        >
          {children}
        </p>
        {action}
      </div>
    </div>
  );
}
