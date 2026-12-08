"use client";

import { useTheme } from "next-themes";
import { Toaster } from "sonner";

/** Avisos cortos (guardado, errores) con los colores del tema. */
export function AppToaster() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      position="top-center"
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      duration={3000}
      offset={{ top: "calc(env(safe-area-inset-top) + 0.75rem)" }}
      mobileOffset={{ top: "calc(env(safe-area-inset-top) + 0.75rem)" }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-3 rounded-2xl border bg-card px-4 py-3 text-card-foreground shadow-lg",
          title: "text-sm font-semibold",
          description: "text-sm text-muted-foreground",
          icon: "flex size-9 shrink-0 items-center justify-center",
          error: "border-destructive/50",
        },
      }}
    />
  );
}
