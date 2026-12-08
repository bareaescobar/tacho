import type { ReactNode } from "react";

import { TachoTip } from "@/components/tacho/TachoTip";
import { cn } from "@/lib/utils";

import { BackButton } from "./BackButton";

type PageHeaderProps = {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  /** Botón de atrás (icono) a la pantalla de la que cuelga esta. */
  back?: { href: string; label: string };
  /** Una línea de Tacho bajo el título (ya elegida de `voice/es.ts`). */
  tacho?: string;
  className?: string;
};

export function PageHeader({
  title,
  description,
  action,
  back,
  tacho,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-4 py-5 md:py-8", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2">
          {back ? <BackButton href={back.href} label={back.label} className="-ml-2" /> : null}
          <div className="flex min-w-0 flex-col gap-1 pt-1">
            <h1 className="text-2xl font-extrabold tracking-tight text-balance md:text-3xl">
              {title}
            </h1>
            {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
          </div>
        </div>
        {action}
      </div>
      {tacho ? <TachoTip>{tacho}</TachoTip> : null}
    </header>
  );
}
