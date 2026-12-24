"use client";

import { Phone, Search } from "lucide-react";
import { useState } from "react";

import { UserAvatar } from "@/components/profile/UserAvatar";
import { Input } from "@/components/ui/input";
import type { PickableFriend } from "@/lib/people/contacts";
import { nameKey } from "@/lib/plans/names";
import { cn } from "@/lib/utils";

/** Elegir gente de Amigos (para cuadrillas y «Me apetece…»). */
export function FriendChips({
  friends,
  selected,
  onToggle,
  label = "Tus amigos",
}: {
  friends: PickableFriend[];
  selected: readonly string[];
  onToggle: (friend: PickableFriend) => void;
  label?: string;
}) {
  const [query, setQuery] = useState("");
  if (friends.length === 0) return null;
  const q = nameKey(query);
  const shown = q ? friends.filter((f) => nameKey(f.name).includes(q)) : friends;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold">{label}</p>
      {friends.length > 12 ? (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar"
            aria-label="Buscar amigos"
            className="pl-9"
          />
        </div>
      ) : null}
      <ul className="flex flex-wrap gap-2">
        {shown.map((f) => {
          const on = selected.includes(f.key);
          return (
            <li key={f.key}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onToggle(f)}
                className={cn(
                  "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border py-1 pr-4 pl-1 text-sm font-semibold transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 active:scale-95",
                  on
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:bg-secondary",
                  !f.userId && !on && "border-dashed",
                )}
              >
                <UserAvatar name={f.name} src={f.avatarUrl} size="sm" />
                {f.name}
                {f.hasPhone ? <Phone className="size-3.5" aria-label="con teléfono" /> : null}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">
        Con borde de puntos: aún no tienen cuenta. Entran igualmente y los invitas por WhatsApp.
      </p>
    </div>
  );
}

/** Para mandar la selección en un formulario. */
export function FriendHiddenInputs({
  friends,
  selected,
}: {
  friends: PickableFriend[];
  selected: readonly string[];
}) {
  return (
    <>
      {friends
        .filter((f) => selected.includes(f.key))
        .map((f) =>
          f.contactId ? (
            <input key={f.key} type="hidden" name="contact" value={f.contactId} />
          ) : f.userId ? (
            <input key={f.key} type="hidden" name="user" value={f.userId} />
          ) : null,
        )}
    </>
  );
}
