"use client";

import { useActionState, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CREW_EMOJIS } from "@/lib/crews";
import type { PickableFriend } from "@/lib/people/contacts";
import { cn } from "@/lib/utils";
import { createCrew, updateCrew, type CrewState } from "@/server/crew-actions";

import { FriendChips, FriendHiddenInputs } from "./FriendChips";

function EmojiPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold">Icono</legend>
      <div className="flex flex-wrap gap-2">
        {CREW_EMOJIS.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={value === e}
            aria-label={`Icono ${e}`}
            onClick={() => onChange(value === e ? "" : e)}
            className={cn(
              "flex size-11 cursor-pointer items-center justify-center rounded-xl border text-xl transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              value === e ? "border-primary bg-primary/15" : "bg-card hover:bg-secondary",
            )}
          >
            {e}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Crear una cuadrilla (nombre + icono + gente de Amigos). */
export function CreateCrewForm({ friends = [] }: { friends?: PickableFriend[] }) {
  const [state, action, pending] = useActionState<CrewState, FormData>(createCrew, {
    status: "idle",
  });
  const [emoji, setEmoji] = useState<string>(CREW_EMOJIS[0]);
  const [picked, setPicked] = useState<string[]>([]);
  return (
    <form action={action} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="crew-name">Nombre de la cuadrilla</Label>
        <Input id="crew-name" name="name" required maxLength={40} placeholder="Los del pádel" />
      </div>
      <EmojiPicker value={emoji} onChange={setEmoji} />
      <input type="hidden" name="emoji" value={emoji} />
      <FriendChips
        friends={friends}
        selected={picked}
        label="¿Quién está en la cuadrilla?"
        onToggle={(f) =>
          setPicked((p) => (p.includes(f.key) ? p.filter((k) => k !== f.key) : [...p, f.key]))
        }
      />
      <FriendHiddenInputs friends={friends} selected={picked} />
      {state.status === "error" ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending}>
        {pending
          ? "Creando…"
          : picked.length
            ? `Crear cuadrilla (${picked.length + 1})`
            : "Crear cuadrilla"}
      </Button>
    </form>
  );
}

/** Editar nombre e icono (solo admin). */
export function EditCrewForm({
  crewId,
  name: initialName,
  emoji: initialEmoji,
}: {
  crewId: string;
  name: string;
  emoji: string | null;
}) {
  const [name, setName] = useState(initialName);
  const [emoji, setEmoji] = useState(initialEmoji ?? "");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const r = await updateCrew(crewId, { name, emoji });
          setMessage(r.ok ? { ok: true, text: "Guardado." } : { ok: false, text: r.message });
        });
      }}
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="crew-edit-name">Nombre</Label>
        <Input
          id="crew-edit-name"
          value={name}
          maxLength={40}
          required
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <EmojiPicker value={emoji} onChange={setEmoji} />
      {message ? (
        <p
          role={message.ok ? "status" : "alert"}
          className={cn(
            "text-sm font-medium",
            message.ok ? "text-muted-foreground" : "text-destructive",
          )}
        >
          {message.text}
        </p>
      ) : null}
      <Button type="submit" variant="outline" disabled={pending}>
        Guardar cambios
      </Button>
    </form>
  );
}
