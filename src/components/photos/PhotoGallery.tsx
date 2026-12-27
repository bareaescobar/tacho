"use client";

/* eslint-disable @next/next/no-img-element -- URLs firmadas que caducan; ya vienen comprimidas. */

import { ChevronLeft, ChevronRight, Loader2, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { deletePhoto } from "@/server/photo-actions";
import type { PhotoView } from "@/server/photos";

export function PhotoGallery({
  planId,
  photos,
  myUserId,
  isOrganizer,
  large = false,
}: {
  planId: string;
  photos: PhotoView[];
  myUserId: string | null;
  isOrganizer: boolean;
  large?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Si se borra la última, se queda en la anterior.
  const safeIndex = index !== null && photos.length ? Math.min(index, photos.length - 1) : null;
  const current = safeIndex !== null ? photos[safeIndex] : null;

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (current && !d.open) d.showModal();
    if (!current && d.open) d.close();
  }, [current]);

  const go = (delta: number) =>
    setIndex(() =>
      safeIndex === null ? null : (safeIndex + delta + photos.length) % photos.length,
    );

  return (
    <>
      <ul
        className="-mx-1 flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 pb-1"
        aria-label="Fotos del plan"
      >
        {photos.map((p, i) => (
          <li key={p.id} className="shrink-0 snap-start">
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="block overflow-hidden rounded-xl border bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              aria-label={`Ver foto ${i + 1} de ${photos.length}`}
            >
              <img
                src={p.url}
                alt=""
                loading="lazy"
                className={
                  large
                    ? "h-56 w-auto max-w-[80vw] object-cover"
                    : "h-32 w-auto max-w-[60vw] object-cover"
                }
              />
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        onClose={() => setIndex(null)}
        aria-label="Foto"
        className="m-auto h-dvh max-h-none w-dvw max-w-none bg-background/95 p-0 text-foreground backdrop:bg-background/80"
      >
        {current ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-2 p-3">
              <span className="text-sm text-muted-foreground">
                {(safeIndex ?? 0) + 1} de {photos.length}
              </span>
              <div className="flex items-center gap-1">
                {current.userId === myUserId || isOrganizer ? (
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        const r = await deletePhoto(planId, current.id);
                        setError(r.ok ? null : r.message);
                      })
                    }
                  >
                    {pending ? (
                      <Loader2 className="animate-spin" aria-hidden />
                    ) : (
                      <Trash2 aria-hidden />
                    )}
                    Quitar foto
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Cerrar"
                  onClick={() => setIndex(null)}
                >
                  <X aria-hidden />
                </Button>
              </div>
            </div>
            {error ? (
              <p role="alert" className="px-3 text-sm text-destructive">
                {error}
              </p>
            ) : null}
            <div className="relative flex min-h-0 flex-1 items-center justify-center p-2">
              <img
                src={current.url}
                alt={`Foto ${(safeIndex ?? 0) + 1} del plan`}
                className="max-h-full max-w-full rounded-lg object-contain"
              />
              {photos.length > 1 ? (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute top-1/2 left-2 -translate-y-1/2 rounded-full"
                    aria-label="Foto anterior"
                    onClick={() => go(-1)}
                  >
                    <ChevronLeft aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full"
                    aria-label="Foto siguiente"
                    onClick={() => go(1)}
                  >
                    <ChevronRight aria-hidden />
                  </Button>
                </>
              ) : null}
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}
