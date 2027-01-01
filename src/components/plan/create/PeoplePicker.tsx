"use client";

import { Phone, Plus, X } from "lucide-react";
import { useState } from "react";

import { UserAvatar } from "@/components/profile/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { alreadyInvited, applyCrew, removeCrew } from "@/lib/crews";
import { normalizePhone } from "@/lib/profile/phone";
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

export type CrewOption = {
  id: string;
  name: string;
  emoji: string | null;
  memberIds: string[];
  /** Gente sin cuenta de la cuadrilla (con teléfono si la añadí yo). */
  guests?: Guest[];
};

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
  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState(false);
  const [duplicate, setDuplicate] = useState<string | null>(null);
  // Quien ya viene con la cuadrilla elegida: se marca y no se puede invitar otra vez.
  const crew = crews.find((c) => c.id === crewId);
  const crewMembers = new Set(crew?.memberIds ?? []);
  const inCrewGuest = (n: string) => hasGuest(crew?.guests ?? [], n);
  const invited = {
    memberNames: known.filter((k) => members.includes(k.id)).map((k) => k.name),
    guestNames: guests.map((g) => g.name),
  };
  const crewBadge = crew ? `${crew.emoji || "🫂"} ${crew.name}` : "";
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

  function withoutCrewGuests(list: Guest[], crew: CrewOption | undefined): Guest[] {
    if (!crew?.guests?.length) return list;
    return list.filter((g) => !hasGuest(crew.guests ?? [], g.name));
  }

  function toggleCrew(crew: CrewOption) {
    if (crewId === crew.id) {
      onChange({
        members: removeCrew(members, crew.memberIds),
        guests: withoutCrewGuests(guests, crew),
        crewId: null,
      });
      return;
    }
    const previous = crews.find((c) => c.id === crewId);
    const base = previous ? removeCrew(members, previous.memberIds) : members;
    onChange({
      members: applyCrew(base, crew.memberIds),
      guests: uniqueGuests([...withoutCrewGuests(guests, previous), ...(crew.guests ?? [])]),
      crewId: crew.id,
    });
  }

  function addGuest() {
    const trimmed = name.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!trimmed) return;
    if (alreadyInvited(trimmed, invited)) {
      const viaCrew =
        crew &&
        alreadyInvited(trimmed, {
          memberNames: known.filter((k) => crewMembers.has(k.id)).map((k) => k.name),
          guestNames: (crew.guests ?? []).map((g) => g.name),
        });
      setDuplicate(`${trimmed} ya está invitado${viaCrew ? ` (viene con ${crew.name})` : ""}.`);
      return;
    }
    setDuplicate(null);
    const normalized = normalizePhone(phone);
    if (phone.trim() && !normalized) {
      setPhoneError(true);
      return;
    }
    onChange({
      members,
      crewId,
      guests: uniqueGuests([...guests, { name: trimmed, phone: normalized }]),
    });
    setName("");
    setPhone("");
    setPhoneError(false);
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
              const fromCrew = crewMembers.has(p.id);
              const selected = fromCrew || members.includes(p.id);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    disabled={fromCrew}
                    title={fromCrew ? `Ya viene con ${crew?.name}` : undefined}
                    onClick={() => toggleMember(p.id)}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border py-1 pr-4 pl-1 text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-card hover:bg-secondary",
                      fromCrew && "opacity-80",
                    )}
                  >
                    <UserAvatar name={p.name} src={p.avatarUrl} size="sm" />
                    {p.name}
                    {fromCrew ? <CrewTag label={crewBadge} /> : null}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {suggestions.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Tus amigos</p>
          <ul className="flex flex-wrap gap-2">
            {suggestions.map((g) => {
              const fromCrew = inCrewGuest(g.name);
              const selected = fromCrew || hasGuest(guests, g.name);
              return (
                <li key={g.name}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    disabled={fromCrew}
                    title={fromCrew ? `Ya viene con ${crew?.name}` : undefined}
                    onClick={() => togglePastGuest(g)}
                    className={cn(
                      "inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1 text-sm font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-default",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-dashed bg-card hover:bg-secondary",
                      fromCrew && "opacity-80",
                    )}
                  >
                    {g.phone ? <Phone className="size-3.5" aria-label="con teléfono" /> : null}
                    {g.name}
                    {fromCrew ? <CrewTag label={crewBadge} /> : null}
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
          onChange({
            members,
            crewId,
            guests: uniqueGuests([
              ...guests,
              ...picked.filter((g) => !alreadyInvited(g.name, invited)),
            ]),
          })
        }
      />

      <div className="flex flex-col gap-2">
        <Label htmlFor="guest-name">Añadir por nombre</Label>
        <Input
          id="guest-name"
          value={name}
          maxLength={40}
          autoComplete="off"
          placeholder="Ana, Luis…"
          onChange={(e) => {
            setName(e.target.value);
            setDuplicate(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addGuest();
            }
          }}
        />
        <div className="flex gap-2">
          <Input
            id="guest-phone"
            type="tel"
            inputMode="tel"
            value={phone}
            autoComplete="off"
            placeholder="Teléfono (opcional)"
            aria-label="Teléfono (opcional)"
            aria-invalid={phoneError || undefined}
            aria-describedby={phoneError ? "guest-phone-error" : undefined}
            onChange={(e) => {
              setPhone(e.target.value);
              setPhoneError(false);
            }}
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
            disabled={!name.trim()}
          >
            <Plus aria-hidden />
          </Button>
        </div>
        {duplicate ? (
          <p role="status" className="text-xs font-medium text-muted-foreground">
            {duplicate}
          </p>
        ) : null}
        {phoneError ? (
          <p id="guest-phone-error" role="alert" className="text-xs font-medium text-destructive">
            Ese teléfono no parece válido. Prueba con 9 cifras o con el prefijo (+34…).
          </p>
        ) : null}
        <p className="text-xs text-muted-foreground">
          Con teléfono, les mandas el enlace directo por WhatsApp y se guardan en tus amigos.
        </p>
      </div>

      {guests.length > 0 ? (
        <ul className="flex flex-wrap gap-2" aria-label="Invitados añadidos">
          {guests.map((g) => (
            <li key={g.name}>
              <span className="inline-flex min-h-9 items-center gap-1 rounded-full bg-secondary py-1 pr-1 pl-3 text-sm font-medium text-secondary-foreground">
                {g.phone ? <Phone className="size-3.5" aria-label="con teléfono" /> : null}
                {g.name}
                {inCrewGuest(g.name) ? (
                  <span className="pr-2">
                    <CrewTag label={crewBadge} />
                  </span>
                ) : (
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
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Etiqueta «viene con la cuadrilla». */
function CrewTag({ label }: { label: string }) {
  return (
    <span className="rounded-full bg-background/25 px-1.5 text-[11px] font-medium">
      <span className="sr-only">, ya viene con </span>
      {label}
    </span>
  );
}
