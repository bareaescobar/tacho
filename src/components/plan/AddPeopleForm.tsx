"use client";

import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { encodeGuest, type Guest } from "@/lib/plans/names";
import { addPeople, type AddPeopleState } from "@/server/plan-actions";
import type { KnownPerson } from "@/server/plans";

import { PeoplePicker } from "./create/PeoplePicker";

function Save({ count }: { count: number }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="flex-1 text-base" disabled={pending || count === 0}>
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      {count > 0 ? `Añadir (${count})` : "Añadir"}
    </Button>
  );
}

export function AddPeopleForm({ planId, known }: { planId: string; known: KnownPerson[] }) {
  const [state, action] = useActionState<AddPeopleState, FormData>(addPeople, { status: "idle" });
  const [members, setMembers] = useState<string[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);

  return (
    <form action={action} className="flex flex-col gap-6" noValidate>
      <input type="hidden" name="planId" value={planId} />
      {members.map((id) => (
        <input key={id} type="hidden" name="member" value={id} />
      ))}
      {guests.map((g) => (
        <input key={g.name} type="hidden" name="guest" value={encodeGuest(g)} />
      ))}
      <PeoplePicker
        known={known}
        members={members}
        guests={guests}
        onChange={(next) => {
          setMembers(next.members);
          setGuests(next.guests);
        }}
      />
      {state.status === "error" ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      ) : null}
      <div className="flex gap-3">
        <Button asChild variant="outline" size="lg">
          <Link href={`/plan/${planId}`}>Volver</Link>
        </Button>
        <Save count={members.length + guests.length} />
      </div>
    </form>
  );
}
