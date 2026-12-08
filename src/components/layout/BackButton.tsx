import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** Atrás siempre igual: un icono redondo arriba a la izquierda. */
export function BackButton({
  href,
  label,
  className,
}: {
  href: string;
  label: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={`Volver ${label}`}
      title={`Volver ${label}`}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-full text-foreground transition-colors hover:bg-secondary active:bg-secondary",
        className,
      )}
    >
      <ArrowLeft className="size-6" aria-hidden />
    </Link>
  );
}
