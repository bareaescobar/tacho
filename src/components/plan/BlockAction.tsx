import { ChevronRight } from "lucide-react";
import Link from "next/link";

/** Acción pequeña a la derecha de la etiqueta de un bloque («Cambiar», «Añadir»). */
export function BlockAction({ href, label, text }: { href: string; label: string; text?: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className="inline-flex min-h-9 items-center gap-0.5 rounded-full px-2 text-sm font-semibold text-primary outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {text ?? label.split(" ")[0]}
      <ChevronRight className="size-4" aria-hidden />
    </Link>
  );
}
