"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { TachoFace } from "@/components/tacho/Tacho";

const UNDO_MS = 5000;

type Result = { ok: boolean; message?: string };

/**
 * Borrar con «Deshacer»: el elemento se oculta al momento y el borrado real
 * se hace a los 5 s (o al salir de la página). Si se pulsa «Deshacer», vuelve.
 */
export function useUndoableDelete(onError?: (message: string) => void) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set());
  const pending = useRef(new Map<string, () => void>());

  const show = (id: string) =>
    setHidden((h) => {
      const next = new Set(h);
      next.delete(id);
      return next;
    });

  const remove = useCallback(
    (id: string, label: string, commit: () => Promise<Result>) => {
      setHidden((h) => new Set(h).add(id));
      let done = false;
      const run = () => {
        if (done) return;
        done = true;
        pending.current.delete(id);
        commit()
          .then((r) => {
            if (!r.ok) {
              show(id);
              onError?.(r.message ?? "Ojú, algo ha fallado. ¿Lo intentamos otra vez?");
            }
          })
          .catch((e) => {
            console.error("[undo] Borrado fallido:", e);
            show(id);
            onError?.("Ojú, algo ha fallado. ¿Lo intentamos otra vez?");
          });
      };
      pending.current.set(id, run);
      const timer = setTimeout(run, UNDO_MS);
      toast(`Quitado: ${label}`, {
        id: `undo-${id}`,
        duration: UNDO_MS,
        icon: <TachoFace size="xs" decorative className="size-9" />,
        action: {
          label: "Deshacer",
          onClick: () => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            pending.current.delete(id);
            show(id);
          },
        },
      });
    },
    [onError],
  );

  // Si se cierra o se sale de la pantalla, se borra lo que quedaba pendiente.
  useEffect(() => {
    const map = pending.current;
    const flush = () => [...map.values()].forEach((run) => run());
    window.addEventListener("pagehide", flush);
    return () => {
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  return { hidden, remove };
}
