"use client";

import { Car, MessageCircle, Trash2, UserPlus, X } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { freeSeats, myRide, rideTotals, withoutRide } from "@/lib/car-rides";

import { addRide, deleteRide, joinRide, leaveRide, type RideResult } from "./actions";

export type RideCardRide = {
  id: string;
  driverId: string;
  seats: number;
  from: string | null;
  time: string | null;
  passengerIds: string[];
};

type Person = { id: string; name: string; attending: boolean };

/** Coches: quién lleva coche y quién va con quién (PLAN.md §4). */
export function CarRidesCard({
  planId,
  people,
  rides,
  myParticipantId,
  isOrganizer,
  canEdit,
  planDay,
  shareUrl,
}: {
  planId: string;
  people: Person[];
  rides: RideCardRide[];
  myParticipantId: string | null;
  isOrganizer: boolean;
  canEdit: boolean;
  planDay: string | null;
  shareUrl: string | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [seats, setSeats] = useState("3");
  const [from, setFrom] = useState("");
  const [time, setTime] = useState("");

  const nameOf = (id: string) => people.find((p) => p.id === id)?.name ?? "Alguien";
  const totals = rideTotals(rides);
  const mine = myRide(rides, myParticipantId);
  const without = withoutRide(people, rides);
  // Para "Subir a…": cualquiera del plan que aún no tenga coche, responda lo que responda.
  const unplaced = withoutRide(
    people.map((p) => ({ ...p, attending: true })),
    rides,
  );

  function run(action: () => Promise<RideResult>, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const r = await action();
      if (!r.ok) setError(r.message);
      else after?.();
    });
  }

  return (
    <section
      id="coches"
      aria-labelledby="rides-title"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Car className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="rides-title" className="font-bold">
            Coches
          </h2>
          <p className="text-xs text-muted-foreground">
            {totals.cars === 0
              ? "Nadie ha puesto coche todavía."
              : `${totals.cars} ${totals.cars === 1 ? "coche" : "coches"} · ${totals.free} ${
                  totals.free === 1 ? "plaza libre" : "plazas libres"
                }`}
          </p>
        </div>
      </header>

      {rides.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {rides.map((ride) => {
            const free = freeSeats(ride);
            const iDrive = ride.driverId === myParticipantId;
            const canManage = canEdit && (iDrive || isOrganizer);
            const iAmIn = ride.passengerIds.includes(myParticipantId ?? "");
            const driverName = nameOf(ride.driverId);
            return (
              <li
                key={ride.id}
                aria-label={`Coche de ${driverName}`}
                className="flex flex-col gap-2 rounded-xl bg-secondary/60 p-3"
              >
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      🚗 {driverName}
                      {iDrive ? (
                        <span className="font-normal text-muted-foreground"> (tú)</span>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {[
                        ride.from ? `Desde ${ride.from}` : null,
                        ride.time ? `Sale a las ${ride.time}` : null,
                      ]
                        .filter(Boolean)
                        .join(" · ") || "Sin punto de salida"}
                      {" · "}
                      {free === 0 ? "Lleno" : `${free} ${free === 1 ? "libre" : "libres"}`}
                    </p>
                  </div>
                  {canManage ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Quitar el coche de ${driverName}`}
                      disabled={pending}
                      onClick={() => run(() => deleteRide(planId, ride.id))}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  ) : null}
                </div>
                {ride.passengerIds.length > 0 ? (
                  <ul className="flex flex-wrap gap-2" aria-label={`Van con ${driverName}`}>
                    {ride.passengerIds.map((pid) => {
                      const canRemove = canEdit && (canManage || pid === myParticipantId);
                      return (
                        <li
                          key={pid}
                          className="inline-flex min-h-9 items-center gap-1 rounded-full bg-background py-1 pr-1 pl-3 text-sm font-medium"
                        >
                          {nameOf(pid)}
                          {canRemove ? (
                            <button
                              type="button"
                              className="flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-secondary"
                              aria-label={`Bajar a ${nameOf(pid)} del coche`}
                              disabled={pending}
                              onClick={() =>
                                run(() =>
                                  leaveRide(
                                    planId,
                                    ride.id,
                                    pid === myParticipantId ? undefined : pid,
                                  ),
                                )
                              }
                            >
                              <X className="size-4" aria-hidden />
                            </button>
                          ) : null}
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {canEdit && myParticipantId && !iDrive && !iAmIn && free > 0 && !mine?.driving ? (
                    <Button
                      size="sm"
                      disabled={pending}
                      onClick={() => run(() => joinRide(planId, ride.id))}
                    >
                      {mine ? "Cambiarme a este coche" : "Me subo"}
                    </Button>
                  ) : null}
                  {canManage && free > 0 && unplaced.length > 0 ? (
                    <label className="flex items-center gap-2 text-sm">
                      <UserPlus className="size-4 text-muted-foreground" aria-hidden />
                      <span className="sr-only">Subir a alguien al coche de {driverName}</span>
                      <select
                        className="min-h-9 rounded-lg border bg-background px-2 text-sm"
                        value=""
                        disabled={pending}
                        aria-label={`Subir a alguien al coche de ${driverName}`}
                        onChange={(e) => {
                          const id = e.target.value;
                          if (id) run(() => joinRide(planId, ride.id, id));
                        }}
                      >
                        <option value="">Subir a…</option>
                        {unplaced
                          .filter((p) => p.id !== ride.driverId)
                          .map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name}
                            </option>
                          ))}
                      </select>
                    </label>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      {without.length > 0 && rides.length > 0 ? (
        <p className="text-sm">
          <span className="font-semibold">Sin coche:</span>{" "}
          <span className="text-muted-foreground">{without.map((p) => p.name).join(", ")}</span>
        </p>
      ) : null}

      {canEdit && myParticipantId && !mine?.driving ? (
        showForm ? (
          <form
            aria-label="Llevo coche"
            className="flex flex-col gap-3 rounded-xl border p-3"
            onSubmit={(e) => {
              e.preventDefault();
              run(
                () => addRide(planId, { seats, from, time, planDay }),
                () => {
                  setShowForm(false);
                  setFrom("");
                  setTime("");
                },
              );
            }}
          >
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="ride-seats">Plazas libres</Label>
                <Input
                  id="ride-seats"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={8}
                  required
                  value={seats}
                  onChange={(e) => setSeats(e.target.value)}
                />
              </div>
              {planDay ? (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="ride-time">Sale a las</Label>
                  <Input
                    id="ride-time"
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              ) : null}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ride-from">Desde (opcional)</Label>
              <Input
                id="ride-from"
                maxLength={80}
                placeholder="Triana, la estación…"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={pending}>
                Poner mi coche
              </Button>
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="outline" onClick={() => setShowForm(true)}>
            <Car aria-hidden />
            Llevo coche
          </Button>
        )
      ) : null}

      {shareUrl && rides.length > 0 ? (
        <Button asChild variant="ghost" className="w-fit">
          <a href={shareUrl} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden />
            Enviar coches al grupo
          </a>
        </Button>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}
