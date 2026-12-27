import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { defaultRecapYear, recapSeason } from "@/lib/recap";

/** En diciembre y enero, Inicio anuncia el resumen del año. */
export function RecapTeaser({ now = new Date() }: { now?: Date }) {
  if (!recapSeason(now)) return null;
  const year = defaultRecapYear(now);
  return (
    <Link
      href={`/resumen/${year}`}
      className="group flex items-center gap-3 rounded-3xl border bg-linear-to-r from-primary/20 via-maybe/20 to-azulejo/20 p-4 text-card-foreground transition-transform motion-safe:animate-rise motion-safe:hover:-translate-y-0.5"
    >
      <span className="text-3xl motion-safe:group-hover:animate-wiggle" aria-hidden>
        🎉
      </span>
      <span className="flex-1">
        <span className="block font-bold">Tu {year} en Tacho</span>
        <span className="block text-sm text-muted-foreground">
          Tus planes, tu gente y tus sitios del año.
        </span>
      </span>
      <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
    </Link>
  );
}
