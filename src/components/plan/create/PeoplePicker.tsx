"use client";

import { Phone, Plus, X } from "lucide-react";
import { useState } from "react";

import { UserAvatar } from "@/components/profile/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uniqueGuests, type Guest } from "@/lib/plans/names";
import { cn } from "@/lib/utils";
import type { KnownPerson } from "@/server/plans";

import { ContactsButton } from "./ContactsButton";

/** "Quién": personas con las que ya has quedado y "Añadir por nombre". */
export function PeoplePicker({
  known,
  members,
  guests,
  onChange,
}: {
  known: KnownPerson[];
  members: string[];
  guests: Guest[];
  onChange: (next: { members: string[]; guests: Guest[] }) => void;
}) {
  const [name, setName] = useState("");

  function toggleMember(id: string) {
    onChange({
      members: members.includes(id) ? members.filter((m) => m !== id) : [...members, id],
      guests,
    });
  }

  function addGuest() {
    const trimmed = name.trim().replace(/\s+/g, " ").slice(0, 40);
    if (!trimmed) return;
    onChange({ members, guests: uniqueGuests([...guests, { name: trimmed, phone: null }]) });
    setName("");
  }

  return (
    <div className="flex flex-col gap-4">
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

      <ContactsButton
        onPick={(picked) => onChange({ members, guests: uniqueGuests([...guests, ...picked]) })}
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
                    onChange({ members, guests: guests.filter((x) => x.name !== g.name) })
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
