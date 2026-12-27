"use client";

import { Eye, Gift, Loader2, Share2, Shuffle, Undo2, X } from "lucide-react";
import { useState, useSyncExternalStore, useTransition, type CSSProperties } from "react";
import { toast } from "sonner";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatEuros } from "@/lib/expenses";
import { canDraw, santaMissing, santaPool, type Exclusion } from "@/lib/secret-santa";
import { secretSantaMessage, whatsappLink } from "@/lib/whatsapp/messages";

import {
  drawSecretSantaAction,
  saveMyWishlist,
  saveSantaExclusions,
  saveSantaSettings,
  undoSecretSanta,
} from "./actions";
import type { SecretSantaView } from "./data";

export type SantaPersonView = {
  id: string;
  name: string;
  userId: string | null;
  rsvp: string;
  isMe: boolean;
};

const CONFETTI = [
  { e: "🎁", x: "-70px", y: "-60px", r: "-25deg" },
  { e: "✨", x: "60px", y: "-70px", r: "20deg" },
  { e: "🎉", x: "-40px", y: "-95px", r: "10deg" },
  { e: "⭐", x: "85px", y: "-30px", r: "35deg" },
  { e: "🎀", x: "-90px", y: "-20px", r: "-40deg" },
  { e: "🥳", x: "20px", y: "-100px", r: "-10deg" },
];

const noop = () => () => {};
const revealKey = (planId: string) => `tacho:santa-revealed:${planId}`;

/** Amigo invisible (PLAN.md §6.11). */
export function SecretSantaCard({
  planId,
  title,
  people,
  isOrganizer,
  canEdit,
  santa,
  planLink,
  revealLine,
}: {
  planId: string;
  title: string;
  people: SantaPersonView[];
  isOrganizer: boolean;
  canEdit: boolean;
  santa: SecretSantaView;
  planLink: string;
  revealLine: string;
}) {
  const [pending, startTransition] = useTransition();
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const pool = santaPool(people);
  const missing = santaMissing(people);
  const me = people.find((p) => p.isMe) ?? null;
  const inPool = !!me && pool.includes(me.id);
  const drawn = !!santa.drawnAt;
  const budget = santa.budgetCents !== null ? formatEuros(santa.budgetCents) : null;
  const date = santa.revealAt
    ? new Intl.DateTimeFormat("es-ES", {
        day: "numeric",
        month: "long",
        timeZone: "Europe/Madrid",
      }).format(new Date(santa.revealAt))
    : null;

  function run(
    action: () => Promise<{ ok: true } | { ok: false; message: string }>,
    okMsg?: string,
  ) {
    startTransition(async () => {
      const r = await action();
      if (!r.ok) toast.error(r.message);
      else if (okMsg) toast.success(okMsg);
    });
  }

  const shareHref = whatsappLink(secretSantaMessage(title, planLink, { budget, date }));

  return (
    <section
      id="amigo-invisible"
      aria-labelledby="santa-title"
      className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Gift className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="santa-title" className="font-semibold">
            Amigo invisible
          </h3>
          <p className="text-sm text-muted-foreground">
            {[budget ? `💶 ${budget}` : null, date ? `📅 ${date}` : null, `${pool.length} personas`]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </header>

      {drawn ? (
        santa.mine ? (
          <Reveal planId={planId} mine={santa.mine} line={revealLine} />
        ) : (
          <p className="rounded-xl bg-muted p-3 text-sm">
            El sorteo ya está hecho y no estás dentro. Si quieres entrar, pide a quien organiza que
            lo repita.
          </p>
        )
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">Entran en el sorteo</p>
          <ul className="flex flex-wrap gap-1.5" aria-label="Personas en el sorteo">
            {pool.map((id) => (
              <li key={id} className="rounded-full bg-secondary px-3 py-1 text-sm">
                {nameOf.get(id)}
              </li>
            ))}
          </ul>
          {missing.length > 0 ? (
            <p className="text-xs text-muted-foreground">
              Sin cuenta todavía ({missing.map((id) => nameOf.get(id)).join(", ")}): tienen que
              abrir su enlace del plan para entrar.
            </p>
          ) : null}
        </div>
      )}

      {inPool && canEdit ? (
        <Wishlist
          key={santa.myWishlist}
          initial={santa.myWishlist}
          pending={pending}
          onSave={(text) => run(() => saveMyWishlist(planId, text), "Lista de deseos guardada")}
        />
      ) : null}

      {isOrganizer && canEdit && !drawn ? (
        <OrganizerTools
          planId={planId}
          people={people.filter((p) => pool.includes(p.id))}
          santa={santa}
          poolIds={pool}
          pending={pending}
          run={run}
        />
      ) : null}

      <div className="flex flex-wrap gap-2">
        {!drawn ? (
          <Button asChild variant="outline" size="sm">
            <a href={shareHref} target="_blank" rel="noreferrer">
              <Share2 aria-hidden />
              Avisar por WhatsApp
            </a>
          </Button>
        ) : null}
        {isOrganizer && canEdit && drawn ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" disabled={pending}>
                <Undo2 aria-hidden />
                Repetir el sorteo
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>¿Repetir el sorteo?</AlertDialogTitle>
                <AlertDialogDescription>
                  Se borra el reparto actual y podrás volver a sortear, por ejemplo si ha entrado
                  alguien nuevo. Avisa a todos de que les puede tocar otra persona.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => run(() => undoSecretSanta(planId), "Sorteo borrado")}
                >
                  Borrar sorteo
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : null}
      </div>
    </section>
  );
}

function Reveal({
  planId,
  mine,
  line,
}: {
  planId: string;
  mine: NonNullable<SecretSantaView["mine"]>;
  line: string;
}) {
  const seen = useSyncExternalStore(
    noop,
    () => {
      try {
        return localStorage.getItem(revealKey(planId)) === mine.receiverId;
      } catch {
        return false;
      }
    },
    () => false,
  );
  const [open, setOpen] = useState(false);
  const shown = open || seen;

  if (!shown) {
    return (
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          try {
            localStorage.setItem(revealKey(planId), mine.receiverId);
          } catch {
            /* sin almacenamiento: se vuelve a tapar al recargar */
          }
        }}
        className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/50 bg-linear-to-br from-primary/15 via-maybe/15 to-azulejo/15 p-4 text-center transition-transform motion-safe:hover:scale-[1.02] motion-safe:active:scale-95"
      >
        <span className="text-4xl motion-safe:animate-wiggle" aria-hidden>
          🎁
        </span>
        <span className="font-semibold">
          <Eye className="mr-1 inline size-4" aria-hidden />
          Descubrir a quién le regalo
        </span>
        <span className="text-xs text-muted-foreground">Mira que no haya nadie al lado 👀</span>
      </button>
    );
  }

  return (
    <div className="relative flex flex-col gap-2 rounded-2xl bg-linear-to-br from-primary/15 via-maybe/15 to-azulejo/15 p-4 motion-safe:animate-pop">
      {open ? (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-1/2 hidden motion-safe:block"
        >
          {CONFETTI.map((b, i) => (
            <span
              key={i}
              className="absolute animate-burst text-2xl"
              style={
                {
                  "--burst-x": b.x,
                  "--burst-y": b.y,
                  "--burst-r": b.r,
                  animationDelay: `${i * 40}ms`,
                } as CSSProperties
              }
            >
              {b.e}
            </span>
          ))}
        </span>
      ) : null}
      <p className="text-sm text-muted-foreground">{line}</p>
      <p className="text-sm">Te toca regalar a</p>
      <p className="text-2xl font-extrabold text-primary" data-testid="santa-receiver">
        {mine.name}
      </p>
      <div className="rounded-xl bg-card/80 p-3 text-sm">
        <p className="mb-1 font-medium">Su lista de deseos</p>
        <p className="whitespace-pre-line text-muted-foreground">
          {mine.wishlist || "Todavía no ha escrito nada. ¡Échale imaginación!"}
        </p>
      </div>
    </div>
  );
}

function Wishlist({
  initial,
  pending,
  onSave,
}: {
  initial: string;
  pending: boolean;
  onSave: (text: string) => void;
}) {
  const [text, setText] = useState(initial);
  const dirty = text.trim() !== initial.trim();
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(text);
      }}
    >
      <Label htmlFor="santa-wishlist">Mi lista de deseos</Label>
      <Textarea
        id="santa-wishlist"
        value={text}
        maxLength={500}
        rows={3}
        placeholder="Un libro de cocina, calcetines graciosos, nada de colonias…"
        onChange={(e) => setText(e.target.value)}
      />
      <p className="text-xs text-muted-foreground">Solo la verá quien te regale.</p>
      {dirty ? (
        <Button type="submit" size="sm" className="w-fit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          Guardar lista
        </Button>
      ) : null}
    </form>
  );
}

function OrganizerTools({
  planId,
  people,
  santa,
  poolIds,
  pending,
  run,
}: {
  planId: string;
  people: SantaPersonView[];
  santa: SecretSantaView;
  poolIds: string[];
  pending: boolean;
  run: (
    action: () => Promise<{ ok: true } | { ok: false; message: string }>,
    okMsg?: string,
  ) => void;
}) {
  const [budget, setBudget] = useState(
    santa.budgetCents !== null ? (santa.budgetCents / 100).toString().replace(".", ",") : "",
  );
  const [date, setDate] = useState(santa.revealAt ? santa.revealAt.slice(0, 10) : "");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const exclusions: Exclusion[] = santa.exclusions;
  const possible = canDraw(poolIds, exclusions);

  const setPairs = (pairs: [string, string][], msg: string) =>
    run(() => saveSantaExclusions(planId, pairs), msg);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-dashed p-3">
      <p className="text-sm font-semibold">Para quien organiza</p>
      <form
        className="grid grid-cols-2 gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          run(() => saveSantaSettings(planId, { budget, revealDate: date }), "Guardado");
        }}
      >
        <div className="flex flex-col gap-1">
          <Label htmlFor="santa-budget">Presupuesto (€)</Label>
          <Input
            id="santa-budget"
            inputMode="decimal"
            placeholder="20"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="santa-date">Día de la entrega</Label>
          <Input
            id="santa-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
        <Button
          type="submit"
          variant="outline"
          size="sm"
          className="col-span-2 w-fit"
          disabled={pending}
        >
          Guardar presupuesto y fecha
        </Button>
      </form>

      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium">Parejas que no pueden tocarse</p>
        {exclusions.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5">
            {exclusions.map(([x, y]) => (
              <li
                key={`${x}-${y}`}
                className="flex items-center gap-1 rounded-full bg-secondary py-1 pr-1 pl-3 text-sm"
              >
                {nameOf.get(x) ?? "…"} ↔ {nameOf.get(y) ?? "…"}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="size-6"
                  aria-label={`Quitar pareja ${nameOf.get(x)} y ${nameOf.get(y)}`}
                  disabled={pending}
                  onClick={() =>
                    setPairs(
                      exclusions.filter(([p, q]) => !(p === x && q === y)).map(([p, q]) => [p, q]),
                      "Pareja quitada",
                    )
                  }
                >
                  <X className="size-3.5" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-muted-foreground">
            Por ejemplo, parejas o hermanos que ya se regalan entre ellos.
          </p>
        )}
        <div className="flex flex-wrap items-end gap-2">
          <select
            aria-label="Primera persona"
            className="h-10 rounded-xl border bg-background px-2 text-sm"
            value={a}
            onChange={(e) => setA(e.target.value)}
          >
            <option value="">Persona…</option>
            {people.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <span aria-hidden>↔</span>
          <select
            aria-label="Segunda persona"
            className="h-10 rounded-xl border bg-background px-2 text-sm"
            value={b}
            onChange={(e) => setB(e.target.value)}
          >
            <option value="">Persona…</option>
            {people
              .filter((p) => p.id !== a)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={!a || !b || a === b || pending}
            onClick={() => {
              setPairs(
                [...exclusions.map(([p, q]) => [p, q] as [string, string]), [a, b]],
                "Pareja añadida",
              );
              setA("");
              setB("");
            }}
          >
            Añadir pareja
          </Button>
        </div>
      </div>

      {poolIds.length < 3 ? (
        <p className="text-sm text-muted-foreground">
          Hacen falta al menos 3 personas con cuenta para sortear.
        </p>
      ) : !possible ? (
        <p className="text-sm text-destructive">
          Con esas parejas prohibidas no sale ningún reparto. Quita alguna.
        </p>
      ) : null}
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button disabled={pending || poolIds.length < 3 || !possible}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Shuffle aria-hidden />}
            Sortear
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Sortear ya entre {poolIds.length} personas?</AlertDialogTitle>
            <AlertDialogDescription>
              Cada uno verá solo a quién le regala. Ni tú podrás ver el reparto completo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => run(() => drawSecretSantaAction(planId), "¡Sorteo hecho! 🎁")}
            >
              Sortear
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
