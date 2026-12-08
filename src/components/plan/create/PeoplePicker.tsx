"use client";

import { Phone, Plus, X } from "lucide-react";
import { useState } from "react";

import { UserAvatar } from "@/components/profile/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { applyCrew, removeCrew } from "@/lib/crews";
import {
  hasGuest,
  nameKey,
  pastGuestSuggestions,
  uniqueGuests,
  type Guest,
} from "@/lib/plans/names";
import { cn } from "@/lib/utils";
import type { KnownPerson } from "@/server/plans";

import { ContactsButton } from "./ContactsButton";

export type CrewOption = { id: string; name: string; emoji: string | null; memberIds: string[] };

/** "Quién": cuadrillas, personas con las que ya has quedado y "Añadir por nombre". */
export function PeoplePicker({
  known,
  crews = [],
  members,
  guests,
  crewId = null,
  pastGuests = [],
  onChange,
}: {
  known: KnownPerson[];
  crews?: CrewOption[];
  members: string[];
  guests: Guest[];
  crewId?: string | null;
  /** Invitados sin cuenta de otros planes míos, para elegirlos de un toque. */
  pastGuests?: Guest[];
  onChange: (next: { members: string[]; guests: Guest[]; crewId: string | null }) => void;
}) {
  const [name, setName] = useState("");
  const suggestions = pastGuestSuggestions(
    pastGuests,
    known.map((k) => k.name),
  );

  function togglePastGuest(g: Guest) {
    onChange({
      members,
      crewId,
      guests: hasGuest(guests, g.name)
        ? guests.filter((x) => nameKey(x.name) !== nameKey(g.name))
        : uniqueGuests([...guests, g]),
    });
  }

  function toggleMember(id: string) {
    onChange({
      members: members.includes(id) ? members.filter((m) => m !== id) : [...members, id],
      guests,
      crewId,
    });
  }

  function toggleCrew(crew: CrewOption) {
    if (crewId === crew.id) {
      onChange({ members: removeCrew(members, crew.memberIds), guests, crewId: null });
      return;
    }
    const previous = crews.find((c) => c.id === crewId);
    const base = previous ? removeCrew(members, previous.memberIds) : members;
    onChange({ members: applyCrew(base, crew.memberIds), guests, crewId: crew.id });
  }

  function addGuest() {
    const trimmed = name.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!trimmed) return;
    onChange({
      members,
      crewId,
      guests: uniqueGuests([...guests, { name: trimmed, phone: null }]),
    });
    setName("");
  }

  return (
    <div className="flex flex-col gap-4">
      {crews.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Tus cuadrillas</p>
          <ul className="flex flex-wrap gap-2">
            {crews.map((c) => {
              const selected = crewId === c.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleCrew(c)}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-4 py-1 text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-card hover:bg-secondary",
                    )}
                  >
                    <span aria-hidden>{c.emoji || "🫂"}</span>
                    {c.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {known.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Con quien ya has quedado</p>
          <ul className="flex flex-wrap gap-2">
            {known.map((p) => {
              const selected = members.includes(p.id);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleMember(p.id)}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border py-1 pr-4 pl-1 text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-card hover:bg-secondary",
                    )}
                  >
                    <UserAvatar name={p.name} src={p.avatarUrl} size="sm" />
                    {p.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {suggestions.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Invitados de otros planes</p>
          <ul className="flex flex-wrap gap-2">
            {suggestions.map((g) => {
              const selected = hasGuest(guests, g.name);
              return (
                <li key={g.name}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => togglePastGuest(g)}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1 text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-dashed bg-card hover:bg-secondary",
                    )}
                  >
                    {g.phone ? <Phone className="size-3.5" aria-label="con teléfono" /> : null}
                    {g.name}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="text-xs text-muted-foreground">
            Aún no tienen cuenta. Cuando abran su enlace y respondan, pasarán a «Con quien ya has
            quedado».
          </p>
        </div>
      ) : null}

      <ContactsButton
        onPick={(picked) =>
          onChange({ members, crewId, guests: uniqueGuests([...guests, ...picked]) })
        }
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="guest-name">Añadir por nombre</Label>
        <div className="flex gap-2">
          <Input
            id="guest-name"
            value={name}
            maxLength={40}
            autoComplete="off"
            placeholder="Ana, Luis…"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addGuest();
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            onClick={addGuest}
            aria-label="Añadir"
          >
            <Plus aria-hidden />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Les mandarás el enlace por WhatsApp para que respondan.
        </p>
      </div>

      {guests.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Invitados añadidos">
          {guests.map((g) => (
            <li key={g.name}>
              <span className="inline-flex min-h-9 items-center gap-1 rounded-full bg-secondary py-1 pr-1 pl-3 text-sm font-medium text-secondary-foreground">
                {g.phone ? <Phone className="size-3.5" aria-label="con teléfono" /> : null}
                {g.name}
                <button
                  type="button"
                  className="flex size-7 cursor-pointer items-center justify-center rounded-full hover:bg-background"
                  aria-label={`Quitar a ${g.name}`}
                  onClick={() =>
                    onChange({ members, crewId, guests: guests.filter((x) => x.name !== g.name) })
                  }
                >
                  <X className="size-4" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
