"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useState, type ReactNode } from "react";

import { TachoTip } from "@/components/tacho/TachoTip";

/**
 * Hoja que sube desde abajo (en PC, panel centrado) para editar un bloque sin
 * perder de vista la ficha. Al cerrarla se vuelve atrás.
 */
export function Sheet({
  title,
  description,
  tacho,
  children,
}: {
  title: string;
  description?: string;
  tacho?: string | null;
  children: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(true);
  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) router.back();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-foreground/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          data-testid="sheet"
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[92dvh] flex-col overflow-hidden rounded-t-3xl border bg-card text-card-foreground shadow-lg data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom md:inset-x-0 md:top-1/2 md:bottom-auto md:mx-auto md:max-h-[85dvh] md:max-w-xl md:-translate-y-1/2 md:rounded-3xl md:data-[state=open]:slide-in-from-bottom-4"
        >
          <div
            className="mx-auto mt-2 h-1.5 w-12 shrink-0 rounded-full bg-muted md:hidden"
            aria-hidden
          />
          <div className="flex items-start gap-3 px-4 pt-3 pb-2 md:px-6 md:pt-5">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <DialogPrimitive.Title className="text-xl font-extrabold">
                {title}
              </DialogPrimitive.Title>
              {description ? (
                <DialogPrimitive.Description className="truncate text-sm text-muted-foreground">
                  {description}
                </DialogPrimitive.Description>
              ) : (
                <DialogPrimitive.Description className="sr-only">
                  {title}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close
              aria-label="Cerrar"
              className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <X className="size-5" aria-hidden />
            </DialogPrimitive.Close>
          </div>
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-4 md:px-6 md:pb-6">
            {tacho ? <TachoTip className="mb-4">{tacho}</TachoTip> : null}
            {children}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
