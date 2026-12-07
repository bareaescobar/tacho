"use client";

import { Ban, Loader2, Pencil, RotateCcw, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { deletePlan, setPlanCancelled } from "@/server/plan-actions";

type Permissions = {
  canEdit: boolean;
  canCancel: boolean;
  canReactivate: boolean;
  canDelete: boolean;
};

/** Editar, cancelar, reactivar y eliminar (solo quien organiza). */
export function PlanOrganizerActions({
  planId,
  title,
  permissions,
}: {
  planId: string;
  title: string;
  permissions: Permissions;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { canEdit, canCancel, canReactivate, canDelete } = permissions;
  if (!canEdit && !canCancel && !canReactivate && !canDelete) return null;

  function run(action: () => Promise<{ ok: boolean; message?: string } | void>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result && !result.ok) setError(result.message ?? "Ha fallado algo. Inténtalo otra vez.");
    });
  }

  return (
    <section
      aria-label="Gestionar el plan"
      className="flex flex-col gap-2 rounded-2xl border bg-card p-4"
    >
      <h2 className="text-sm font-semibold text-muted-foreground">Organizas tú</h2>

      {canEdit ? (
        <Button asChild variant="outline" className="justify-start">
          <Link href={`/plan/${planId}/editar`}>
            <Pencil aria-hidden />
            Editar plan
          </Link>
        </Button>
      ) : null}

      {canReactivate ? (
        <Button
          variant="outline"
          className="justify-start"
          disabled={pending}
          onClick={() => run(() => setPlanCancelled(planId, false))}
        >
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <RotateCcw aria-hidden />}
          Reactivar plan
        </Button>
      ) : null}

      {canCancel ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="justify-start" disabled={pending}>
              <Ban aria-hidden />
              Cancelar plan
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Cancelar «{title}»?</AlertDialogTitle>
              <AlertDialogDescription>
                Todos los invitados verán el plan como cancelado. Podrás reactivarlo después.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Volver</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => run(() => setPlanCancelled(planId, true))}
              >
                Cancelar plan
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}

      {canDelete ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="ghost"
              className="justify-start text-destructive hover:text-destructive"
              disabled={pending}
            >
              <Trash2 aria-hidden />
              Eliminar plan
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar «{title}»?</AlertDialogTitle>
              <AlertDialogDescription>
                Se borra para todos, con sus respuestas e historial. No se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Volver</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => run(() => deletePlan(planId))}
              >
                Eliminar
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
