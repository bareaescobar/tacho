"use client";

import { Loader2, UserPlus } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { PickableFriend } from "@/lib/people/contacts";
import { addCrewPeople } from "@/server/crew-actions";

import { FriendChips } from "./FriendChips";

/** En la ficha de la cuadrilla: meter a gente de Amigos. */
export function AddCrewPeople({ crewId, friends }: { crewId: string; friends: PickableFriend[] }) {
  const [picked, setPicked] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (friends.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Todos tus amigos ya están aquí. Para alguien nuevo, añádelo en Amigos o mándale el enlace.
      </p>
    );
  }

  const chosen = friends.filter((f) => picked.includes(f.key));
  return (
    <div className="flex flex-col gap-3">
      <FriendChips
        friends={friends}
        selected={picked}
        label="Elige de tus amigos"
        onToggle={(f) =>
          setPicked((p) => (p.includes(f.key) ? p.filter((k) => k !== f.key) : [...p, f.key]))
        }
      />
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <Button
        type="button"
        disabled={pending || chosen.length === 0}
        onClick={() =>
          startTransition(async () => {
            const r = await addCrewPeople(crewId, {
              contactIds: chosen.flatMap((f) => (f.contactId ? [f.contactId] : [])),
              userIds: chosen.flatMap((f) => (!f.contactId && f.userId ? [f.userId] : [])),
            });
            if (r.ok) {
              setError(null);
              setPicked([]);
              toast.success(
                chosen.length === 1
                  ? `${chosen[0].name} ya está dentro`
                  : `${chosen.length} personas dentro`,
              );
            } else setError(r.message);
          })
        }
      >
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <UserPlus aria-hidden />}
        {chosen.length ? `Añadir a la cuadrilla (${chosen.length})` : "Añadir a la cuadrilla"}
      </Button>
    </div>
  );
}
