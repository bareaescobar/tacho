import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Un bloque de la ficha del plan (Cuándo, Dónde, Quién, Gastos, Extras):
 * etiqueta pequeña con icono, acción opcional a la derecha y su contenido.
 */
export function PlanBlock({
  id,
  icon: Icon,
  label,
  action,
  children,
  className,
}: {
  id: string;
  icon: LucideIcon;
  label: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-label`}
      className={cn(
        "flex scroll-mt-24 flex-col gap-2 motion-safe:animate-in motion-safe:duration-500 motion-safe:fade-in motion-safe:slide-in-from-bottom-2",
        className,
      )}
    >
      <div className="flex min-h-9 items-center justify-between gap-2 px-1">
        <h2
          id={`${id}-label`}
          className="flex items-center gap-1.5 text-sm font-bold tracking-wide text-muted-foreground uppercase"
        >
          <Icon className="size-4 text-primary" aria-hidden />
          {label}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Caja de un bloque (para los que no traen su propia tarjeta). */
export function BlockCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}
