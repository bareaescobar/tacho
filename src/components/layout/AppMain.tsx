"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { WaTestBanner } from "@/components/feedback/WaTestGuard";
import { cn } from "@/lib/utils";

import { isFocusRoute } from "./nav";

/** Contenido principal: deja hueco a la barra inferior solo cuando se ve. */
export function AppMain({ children }: { children: ReactNode }) {
  const focus = isFocusRoute(usePathname());
  return (
    <main
      id="contenido"
      className={cn(
        "mx-auto w-full max-w-5xl flex-1 px-4 pt-safe md:px-8 md:pb-10",
        focus ? "pb-6" : "pb-28",
      )}
    >
      <WaTestBanner />
      {children}
    </main>
  );
}
