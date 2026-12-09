"use client";

import { ChevronRight, MessageCircle, Search, UserPlus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { UserAvatar } from "@/components/profile/UserAvatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { countDuplicates, type Friend } from "@/lib/people/contacts";
import { nameKey } from "@/lib/plans/names";

/** Amigos: gente que has añadido a tus planes. Con buscador si son muchos. */
export function FriendsList({ friends, canEdit }: { friends: Friend[]; canEdit: boolean }) {
  const [query, setQuery] = useState("");
  const shown = useMemo(() => {
    const q = nameKey(query);
    return q ? friends.filter((f) => nameKey(f.name).includes(q)) : friends;
  }, [friends, query]);
  const dups = useMemo(() => countDuplicates(friends), [friends]);

  return (
    <div className="flex flex-col gap-3">
      {friends.length > 8 ? (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre"
            aria-label="Buscar amigos"
            className="pl-9"
          />
        </div>
      ) : null}
      {canEdit && dups > 1 ? (
        <p className="rounded-2xl border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
          Hay nombres que se parecen. Abre uno y usa <strong>«Es la misma persona»</strong> para
          fusionarlos.
        </p>
      ) : null}
      <ul className="flex flex-col gap-2" aria-label="Amigos">
        {shown.map((f) => (
          <li key={f.key}>
            <Link
              href={f.href}
              className="flex min-h-14 items-center gap-3 rounded-2xl border bg-card p-2 pr-3 text-card-foreground transition-colors outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <UserAvatar name={f.name} src={f.avatarUrl} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate font-semibold">{f.name}</span>
                <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                  {f.phone ? (
                    <>
                      <MessageCircle className="size-3.5" aria-hidden />
                      {f.phone}
                    </>
                  ) : f.userId ? (
                    "Usa Tacho"
                  ) : (
                    "Sin WhatsApp"
                  )}
                </span>
              </span>
              <ChevronRight className="size-5 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
        {shown.length === 0 && query ? (
          <li className="px-1 text-sm text-muted-foreground">Nadie se llama así.</li>
        ) : null}
      </ul>
      {canEdit ? (
        <Button asChild variant="outline">
          <Link href="/personas/contacto/nuevo">
            <UserPlus aria-hidden />
            Añadir amigo
          </Link>
        </Button>
      ) : null}
    </div>
  );
}
