"use client";

import { Check, Loader2 } from "lucide-react";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { ActionBar } from "@/components/layout/ActionBar";
import { PeoplePicker } from "@/components/plan/create/PeoplePicker";
import { UserAvatar } from "@/components/profile/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { encodeGuest, type Guest } from "@/lib/plans/names";
import { cn } from "@/lib/utils";
import { editMemory, type EditMemoryState } from "@/server/plan-actions";
import type { KnownPerson } from "@/server/plans";

function Save() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="flex-1 text-base" disabled={pending}>
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      Guardar recuerdo
    </Button>
  );
}

export type MemoryPerson = {
  id: string;
  name: string;
  avatarUrl: string | null;
  attended: boolean;
};

/** Corregir un plan pasado: título, sitio y quién fue de verdad. */
export function EditMemoryForm({
  planId,
  defaults,
  people,
  known,
  pastGuests,
}: {
  planId: string;
  defaults: { title: string; placeName: string; placeAddress: string };
  people: MemoryPerson[];
  known: KnownPerson[];
  pastGuests: Guest[];
}) {
  const [state, action] = useActionState<EditMemoryState, FormData>(editMemory, {
    status: "idle",
  });
  const [attended, setAttended] = useState<string[]>(
    people.filter((p) => p.attended).map((p) => p.id),
  );
  const [members, setMembers] = useState<string[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [showMore, setShowMore] = useState(false);

  function toggle(id: string) {
    setAttended((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  }

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="planId" value={planId} />
      {attended.map((id) => (
        <input key={id} type="hidden" name="attended" value={id} />
      ))}
      {members.map((id) => (
        <input key={id} type="hidden" name="member" value={id} />
      ))}
      {guests.map((g) => (
        <input key={g.name} type="hidden" name="guest" value={encodeGuest(g)} />
      ))}

      <div className="flex flex-col gap-2">
        <Label htmlFor="memory-title">Título</Label>
        <Input id="memory-title" name="title" defaultValue={defaults.title} maxLength={80} />
      </div>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">Dónde fue</legend>
        <div className="flex flex-col gap-2">
          <Label htmlFor="memory-place">Sitio</Label>
          <Input
            id="memory-place"
            name="placeName"
            defaultValue={defaults.placeName}
            maxLength={120}
            placeholder="Bar La Taberna, casa de Ana…"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="memory-address">
            Dirección <span className="font-normal text-muted-foreground">(opcional)</span>
          </Label>
          <Input
            id="memory-address"
            name="placeAddress"
            defaultValue={defaults.placeAddress}
            maxLength={300}
            placeholder="Calle Betis 12, Sevilla"
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">
          Quién fue{" "}
          <span className="font-normal text-muted-foreground">
            ({attended.length} de {people.length})
          </span>
        </legend>
        <ul className="flex flex-col gap-2">
          {people.map((p) => {
            const checked = attended.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggle(p.id)}
                  className={cn(
                    "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-2xl border p-2 pr-4 text-left font-semibold transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
                    checked ? "border-primary bg-primary/10" : "bg-card hover:bg-secondary",
                  )}
                >
                  <UserAvatar name={p.name} src={p.avatarUrl} size="sm" />
                  <span className="flex-1">{p.name}</span>
                  <span
                    aria-hidden
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full border-2",
                      checked
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/40",
                    )}
                  >
                    {checked ? <Check className="size-4" strokeWidth={3} /> : null}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </fieldset>

      {showMore ? (
        <div className="flex flex-col gap-3">
          <p className="text-sm font-semibold">Vino alguien más</p>
          <PeoplePicker
            known={known}
            pastGuests={pastGuests}
            members={members}
            guests={guests}
            onChange={(next) => {
              setMembers(next.members);
              setGuests(next.guests);
            }}
          />
        </div>
      ) : (
        <Button
          type="button"
          variant="outline"
          className="w-fit border-dashed"
          onClick={() => setShowMore(true)}
        >
          Vino alguien más
        </Button>
      )}

      {state.status === "error" ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      ) : null}

      <ActionBar>
        <Save />
      </ActionBar>
    </form>
  );
}
