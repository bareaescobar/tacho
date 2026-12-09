"use client";

import { Merge, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

import { useTachoToast } from "@/components/feedback/useTachoToast";
import { UserAvatar } from "@/components/profile/UserAvatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { canMerge, likelyDuplicates, mergeStep, type Friend } from "@/lib/people/contacts";
import { nameKey } from "@/lib/plans/names";
import { cn } from "@/lib/utils";
import { deleteContact, mergeContact } from "@/server/contact-actions";

/** «Es la misma persona que…» (fusionar) y «Quitar de Amigos». */
export function FriendActions({ self, friends }: { self: Friend; friends: Friend[] }) {
  const router = useRouter();
  const toast = useTachoToast();
  const [pending, startTransition] = useTransition();
  const [chosen, setChosen] = useState<Friend | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [query, setQuery] = useState("");

  const suggestions = useMemo(() => likelyDuplicates(self, friends), [self, friends]);
  const candidates = useMemo(() => {
    const q = nameKey(query);
    return friends.filter((f) => canMerge(self, f) && (!q || nameKey(f.name).includes(q)));
  }, [self, friends, query]);
  const list = showAll ? candidates : suggestions;

  function merge(other: Friend) {
    const step = mergeStep(self, other);
    if (!step) return;
    startTransition(async () => {
      const r = await mergeContact(step.fromContactId, step.into);
      if (!r.ok) return toast.error(r.message);
      setChosen(null);
      router.push(r.href);
    });
  }

  function remove() {
    startTransition(async () => {
      const r = await deleteContact({
        contactId: self.contactId,
        userId: self.contactId ? null : self.userId,
      });
      if (!r.ok) return toast.error(r.message);
      router.push(r.href);
    });
  }

  const keeper = chosen && chosen.userId && !self.userId ? chosen : self;
  const gone = chosen ? (keeper === self ? chosen : self) : null;

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-labelledby="merge-title"
        className="flex flex-col gap-3 rounded-3xl border bg-card p-4 text-card-foreground shadow-sm md:p-6"
      >
        <div>
          <h2 id="merge-title" className="font-bold">
            Es la misma persona que…
          </h2>
          <p className="text-sm text-muted-foreground">
            Si {self.name} sale dos veces, júntalos en uno. Sus planes se quedan.
          </p>
        </div>
        {showAll && candidates.length > 6 ? (
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por nombre"
            aria-label="Buscar con quién fusionar"
            className="h-11 rounded-xl border bg-background px-3 text-sm"
          />
        ) : null}
        {list.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {list.map((f) => (
              <li key={f.key}>
                <button
                  type="button"
                  onClick={() => setChosen(f)}
                  disabled={pending}
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 rounded-2xl border bg-background p-2 pr-3 text-left transition-colors outline-none hover:bg-secondary focus-visible:ring-[3px] focus-visible:ring-ring/50",
                  )}
                >
                  <UserAvatar name={f.name} src={f.avatarUrl} size="sm" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">{f.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {f.phone ?? (f.userId ? "Usa Tacho" : "Sin WhatsApp")}
                    </span>
                  </span>
                  <Merge className="size-4 text-muted-foreground" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            {showAll ? "No hay nadie con quien fusionar." : "No veo a nadie parecido."}
          </p>
        )}
        {!showAll && candidates.length > suggestions.length ? (
          <Button variant="ghost" className="self-start" onClick={() => setShowAll(true)}>
            Elegir de todos mis amigos
          </Button>
        ) : null}
      </section>

      <AlertDialog open={chosen !== null} onOpenChange={(open) => !open && setChosen(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              ¿Fusionar a {self.name} y {chosen?.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Se quedará {keeper.name}
              {gone ? ` con los planes de ${gone.name}` : ""}. Si a uno le falta el WhatsApp, coge
              el del otro. No se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction disabled={pending} onClick={() => chosen && merge(chosen)}>
              Fusionar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            variant="ghost"
            className="self-start text-destructive hover:text-destructive"
            disabled={pending}
          >
            <Trash2 aria-hidden />
            Quitar de Amigos
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Quitar a {self.name} de tus amigos?</AlertDialogTitle>
            <AlertDialogDescription>
              {self.userId
                ? "Dejará de salir en tu lista y se borra su WhatsApp. Sigue en los planes que compartís."
                : "Se borra de tu agenda con su WhatsApp. Sigue en los planes donde ya estaba."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>
              Quitar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
