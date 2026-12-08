import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Botones de guardar de un formulario: se quedan fijos abajo mientras haces
 * scroll y, al final del formulario, se convierten en su pie. Pensado para ir
 * dentro de las tarjetas `p-4 md:p-6`.
 */
export function ActionBar({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      data-testid="action-bar"
      className={cn(
        "sticky bottom-0 z-30 -mx-4 -mb-4 flex gap-3 rounded-b-3xl border-t bg-card/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur supports-[backdrop-filter]:bg-card/85 md:-mx-6 md:-mb-6 md:px-6 md:pb-6",
        className,
      )}
    >
      {children}
    </div>
  );
}
