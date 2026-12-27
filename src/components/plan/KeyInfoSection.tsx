"use client";

import { Loader2, Plus, X } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";

import { useTachoToast } from "@/components/feedback/useTachoToast";
import { useUndoableDelete } from "@/components/feedback/useUndoableDelete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { guessKeyInfoIcon, keyInfoHref, type KeyInfoSuggestion } from "@/lib/plans/key-info";
import type { KeyInfoView } from "@/server/plans";
import { addKeyInfo, deleteKeyInfo, type FormState } from "@/server/place-actions";

import { Chip } from "./create/Chip";
import { KeyInfoIcon } from "./KeyInfoIcon";

function AddButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
      Añadir
    </Button>
  );
}

/** Info clave fijada: pista, código, teléfono… (PLAN.md §6.3). */
export function KeyInfoSection({
  planId,
  items,
  canEdit,
  suggestions,
  startOpen = false,
}: {
  planId: string;
  items: KeyInfoView[];
  canEdit: boolean;
  suggestions: readonly KeyInfoSuggestion[];
  /** Viene de «Añadir al plan → Dato clave»: el formulario ya abierto. */
  startOpen?: boolean;
}) {
  const [open, setOpen] = useState(startOpen && canEdit);
  const [label, setLabel] = useState("");
  const [icon, setIcon] = useState("");
  const [state, action] = useActionState<FormState, FormData>(addKeyInfo, { status: "idle" });
  const valueRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const toast = useTachoToast();
  const undo = useUndoableDelete((m) => toast.error(m));

  useEffect(() => {
    if (state.status === "saved") {
      toast("keyInfoSavedToast");
      formRef.current?.reset();
      // eslint-disable-next-line react-hooks/set-state-in-effect -- limpiar el formulario tras guardar
      setLabel("");
      setIcon("");
    }
  }, [state, toast]);

  if (items.length === 0 && !(canEdit && open)) return null;
  const unused = suggestions.filter((s) => !items.some((i) => i.label === s.label));

  return (
    <section aria-labelledby="info-clave" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id="info-clave" className="text-sm font-semibold text-muted-foreground">
          Info clave
        </h2>
        {canEdit && !open ? (
          <Button variant="ghost" size="sm" onClick={() => setOpen(true)}>
            <Plus aria-hidden />
            Añadir info
          </Button>
        ) : null}
      </div>

      {items.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {items
            .filter((item) => !undo.hidden.has(item.id))
            .map((item) => {
              const href = keyInfoHref(item.value);
              return (
                <li
                  key={item.id}
                  className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card px-3 py-2"
                >
                  <KeyInfoIcon name={item.icon} className="size-5 shrink-0 text-azulejo" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="text-xs text-muted-foreground">{item.label}</span>
                    {href ? (
                      <a
                        href={href}
                        target={href.startsWith("http") ? "_blank" : undefined}
                        rel="noopener noreferrer"
                        className="truncate font-semibold text-primary underline-offset-4 hover:underline"
                      >
                        {item.value}
                      </a>
                    ) : (
                      <span className="font-semibold break-words select-all">{item.value}</span>
                    )}
                  </div>
                  {canEdit ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Quitar ${item.label}`}
                      onClick={() =>
                        undo.remove(item.id, item.label, () => deleteKeyInfo(planId, item.id))
                      }
                    >
                      <X aria-hidden />
                    </Button>
                  ) : null}
                </li>
              );
            })}
        </ul>
      ) : null}

      {canEdit && open ? (
        <form
          ref={formRef}
          action={action}
          className="flex flex-col gap-3 rounded-2xl border bg-card p-4"
          noValidate
        >
          <input type="hidden" name="planId" value={planId} />
          <input type="hidden" name="icon" value={icon || guessKeyInfoIcon(label)} />
          {unused.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {unused.map((s) => (
                <Chip
                  key={s.label}
                  selected={label === s.label}
                  onClick={() => {
                    setLabel(s.label);
                    setIcon(s.icon);
                    valueRef.current?.focus();
                  }}
                >
                  <KeyInfoIcon name={s.icon} className="size-4" />
                  {s.label}
                </Chip>
              ))}
            </div>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="ki-label">Etiqueta</Label>
              <Input
                id="ki-label"
                name="label"
                value={label}
                maxLength={40}
                placeholder="Pista, código puerta…"
                onChange={(e) => {
                  setLabel(e.target.value);
                  setIcon("");
                }}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="ki-value">Dato</Label>
              <Input
                id="ki-value"
                name="value"
                ref={valueRef}
                maxLength={200}
                placeholder="Pista 3, 4512#…"
              />
            </div>
          </div>
          {state.status === "error" ? (
            <p role="alert" className="text-sm text-destructive">
              {state.message}
            </p>
          ) : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cerrar
            </Button>
            <AddButton />
          </div>
        </form>
      ) : null}
    </section>
  );
}
