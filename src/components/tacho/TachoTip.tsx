import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import { TachoFace } from "./Tacho";

/** Tacho en pequeño con un bocadillo de una línea, para cabeceras y avisos. */
export function TachoTip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <TachoFace size="xs" decorative className="size-10" />
      <p
        data-testid="tacho-tip"
        className="relative rounded-2xl rounded-bl-sm border bg-card px-3 py-2 text-sm font-medium text-card-foreground shadow-xs"
        suppressHydrationWarning
      >
        {children}
      </p>
    </div>
  );
}
