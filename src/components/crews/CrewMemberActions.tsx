"use client";

import { LogOut, UserMinus } from "lucide-react";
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
import { removeCrewGuest, removeCrewMember } from "@/server/crew-actions";

/** "Salir de la cuadrilla" o "Quitar a X" (admin), con confirmación. */
export function CrewMemberAction({
  crewId,
  userId,
  name,
  self,
  crewName,
  guestId,
}: {
  crewId: string;
  userId: string | null;
  /** Persona sin cuenta de la cuadrilla. */
  guestId?: string;
  name: string;
  self: boolean;
  crewName: string;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const label = self ? "Salir de la cuadrilla" : `Quitar a ${name}`;
  return (
    <>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          {self ? (
            <Button
              variant="ghost"
              className="justify-start text-destructive hover:text-destructive"
              disabled={pending}
            >
              <LogOut aria-hidden />
              {label}
            </Button>
          ) : (
            <Button variant="ghost" size="icon" aria-label={label} disabled={pending}>
              <UserMinus aria-hidden />
            </Button>
          )}
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {self ? `¿Salir de «${crewName}»?` : `¿Quitar a ${name}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {self
                ? "Dejarás de verla en Personas. Los planes en los que estás no cambian."
                : "Dejará de estar en la cuadrilla. Sus planes no cambian."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() =>
                startTransition(async () => {
                  setError(null);
                  const r = guestId
                    ? await removeCrewGuest(crewId, guestId)
                    : userId
                      ? await removeCrewMember(crewId, userId)
                      : null;
                  if (r && !r.ok) setError(r.message);
                })
              }
            >
              {self ? "Salir" : "Quitar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </>
  );
}
