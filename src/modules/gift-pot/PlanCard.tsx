"use client";

import { Check, Loader2, MessageCircle, PiggyBank } from "lucide-react";
import { useState, useTransition } from "react";

import { useTachoToast } from "@/components/feedback/useTachoToast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatEuros } from "@/lib/expenses";
import { potSummary, type PotPerson } from "@/lib/gift-pot";
import { cn } from "@/lib/utils";
import { giftPotMessage, whatsappLink } from "@/lib/whatsapp/messages";

import { saveGiftPot, setGiftPotPaid } from "./actions";
import type { GiftPotView } from "./data";

export type GiftPotPerson = PotPerson & { isMe: boolean };

const SELECT =
  "h-11 w-full rounded-xl border bg-background px-3 text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none";

/** Bote para el regalo (H19). Quien cumple no lo ve. */
export function GiftPotCard({
  planId,
  title,
  people,
  pot,
  canEdit,
  planLink,
}: {
  planId: string;
  title: string;
  people: GiftPotPerson[];
  pot: GiftPotView;
  canEdit: boolean;
  planLink: string;
}) {
  const toast = useTachoToast();
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const configured = !!(pot.honoreeId || pot.gift || pot.perPersonCents);
  const [editing, setEditing] = useState(!configured);
  const nameOf = (id: string | null) => people.find((p) => p.id === id)?.name ?? null;
  const honoree = nameOf(pot.honoreeId);
  const collector = nameOf(pot.collectorId);
  const s = potSummary({
    people,
    honoreeId: pot.honoreeId,
    paidIds: pot.paidIds,
    perPersonCents: pot.perPersonCents,
  });
  const paidSet = new Set(pot.paidIds);
  const perPerson = pot.perPersonCents ? formatEuros(pot.perPersonCents) : null;
  const share = whatsappLink(
    giftPotMessage({ title, honoree, gift: pot.gift, perPerson, collector, link: planLink }),
  );

  function togglePaid(id: string) {
    setBusy(id);
    startTransition(async () => {
      const r = await setGiftPotPaid(planId, id, !paidSet.has(id));
      setBusy(null);
      setError(r.ok ? null : r.message);
    });
  }

  return (
    <section
      id="bote"
      aria-labelledby="gift-pot-title"
      className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <PiggyBank className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="gift-pot-title" className="font-semibold">
            Bote regalo
          </h3>
          <p className="text-sm text-muted-foreground">
            {honoree ? `🤫 ${honoree} no ve esto` : "🤫 La persona del cumple no verá esto"}
          </p>
        </div>
      </header>

      {configured && !editing ? (
        <>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            {pot.gift ? (
              <div className="col-span-2 rounded-xl bg-secondary/50 p-2.5">
                <dt className="text-xs text-muted-foreground">Regalo</dt>
                <dd className="font-semibold">🎁 {pot.gift}</dd>
              </div>
            ) : null}
            {perPerson ? (
              <div className="rounded-xl bg-secondary/50 p-2.5">
                <dt className="text-xs text-muted-foreground">Por persona</dt>
                <dd className="font-semibold">{perPerson}</dd>
              </div>
            ) : null}
            {collector ? (
              <div className="rounded-xl bg-secondary/50 p-2.5">
                <dt className="text-xs text-muted-foreground">Lo recoge</dt>
                <dd className="font-semibold">{collector}</dd>
              </div>
            ) : null}
          </dl>

          {pot.wishlist ? (
            <div className="rounded-xl border border-dashed p-3 text-sm">
              <p className="mb-1 font-semibold">💡 Lista de deseos de {honoree}</p>
              <p className="whitespace-pre-line">{pot.wishlist}</p>
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">
                {s.paid.length} de {s.contributors.length} han puesto
              </span>
              {s.goalCents ? (
                <span className="text-muted-foreground tabular-nums">
                  {formatEuros(s.collectedCents)} / {formatEuros(s.goalCents)}
                </span>
              ) : null}
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Bote"
              aria-valuenow={s.progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-going transition-[width] duration-500"
                style={{ width: `${s.progress}%` }}
              />
            </div>
          </div>

          <ul className="flex flex-col gap-1" aria-label="Quién ha puesto">
            {s.contributors.map((p) => {
              const paid = paidSet.has(p.id);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={!canEdit || pending}
                    aria-pressed={paid}
                    aria-label={`${p.isMe ? "Tú" : p.name}: ${paid ? "ha puesto" : "pendiente"}`}
                    onClick={() => togglePaid(p.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-secondary/50 disabled:opacity-100",
                      paid && "bg-going/10",
                    )}
                  >
                    <span
                      className={cn(
                        "flex size-6 shrink-0 items-center justify-center rounded-full border-2",
                        paid
                          ? "border-going bg-going text-background"
                          : "border-muted-foreground/40",
                      )}
                      aria-hidden
                    >
                      {busy === p.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : paid ? (
                        <Check className="size-3.5" />
                      ) : null}
                    </span>
                    <span className="flex-1 font-medium">{p.isMe ? "Tú" : p.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {paid ? "Ha puesto" : "Pendiente"}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm">
              <a href={share} target="_blank" rel="noreferrer">
                <MessageCircle aria-hidden />
                Avisar por WhatsApp
              </a>
            </Button>
            {canEdit ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>
                Cambiar el bote
              </Button>
            ) : null}
          </div>
          <p className="text-xs text-muted-foreground">
            Manda el aviso a un chat donde no esté la persona del cumple.
          </p>
        </>
      ) : canEdit ? (
        <PotForm
          people={people}
          pot={pot}
          pending={pending}
          onCancel={configured ? () => setEditing(false) : undefined}
          onSubmit={(input) =>
            startTransition(async () => {
              const r = await saveGiftPot(planId, input);
              setError(r.ok ? null : r.message);
              if (r.ok) {
                setEditing(false);
                toast("savedToast");
              }
            })
          }
        />
      ) : (
        <p className="text-sm text-muted-foreground">Todavía no hay bote montado.</p>
      )}

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}

function PotForm({
  people,
  pot,
  pending,
  onSubmit,
  onCancel,
}: {
  people: GiftPotPerson[];
  pot: GiftPotView;
  pending: boolean;
  onSubmit: (input: {
    honoreeId: string;
    collectorId: string;
    gift: string;
    perPerson: string;
  }) => void;
  onCancel?: () => void;
}) {
  const [honoreeId, setHonoreeId] = useState(pot.honoreeId ?? "");
  const [collectorId, setCollectorId] = useState(
    pot.collectorId ?? people.find((p) => p.isMe)?.id ?? "",
  );
  const [gift, setGift] = useState(pot.gift ?? "");
  const [perPerson, setPerPerson] = useState(
    pot.perPersonCents ? (pot.perPersonCents / 100).toLocaleString("es-ES") : "",
  );
  return (
    <form
      aria-label="Montar el bote"
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit({ honoreeId, collectorId, gift, perPerson });
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pot-honoree">¿De quién es el cumple?</Label>
        <select
          id="pot-honoree"
          className={SELECT}
          value={honoreeId}
          onChange={(e) => setHonoreeId(e.target.value)}
        >
          <option value="">No está en el plan</option>
          {people
            .filter((p) => !p.isMe)
            .map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
        </select>
        <p className="text-xs text-muted-foreground">Esa persona dejará de ver el bote.</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="pot-gift">
          Regalo <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id="pot-gift"
          value={gift}
          maxLength={200}
          placeholder="Unas zapatillas, una escapada…"
          onChange={(e) => setGift(e.target.value)}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pot-per-person">Por persona (€)</Label>
          <Input
            id="pot-per-person"
            inputMode="decimal"
            placeholder="15"
            value={perPerson}
            onChange={(e) => setPerPerson(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="pot-collector">Lo recoge</Label>
          <select
            id="pot-collector"
            className={SELECT}
            value={collectorId}
            onChange={(e) => setCollectorId(e.target.value)}
          >
            <option value="">Nadie aún</option>
            {people
              .filter((p) => p.id !== honoreeId)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.isMe ? "Yo" : p.name}
                </option>
              ))}
          </select>
        </div>
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          Guardar bote
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" onClick={onCancel}>
            Cancelar
          </Button>
        ) : null}
      </div>
    </form>
  );
}
