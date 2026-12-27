"use client";

import { Loader2, Minus, Plus, X } from "lucide-react";
import { useState, useTransition } from "react";

import { useTachoToast } from "@/components/feedback/useTachoToast";
import { useUndoableDelete } from "@/components/feedback/useUndoableDelete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { formatPlanDate } from "@/lib/dates";
import { FP_EARN_PRESETS, fpBalance, type FpEntry } from "@/lib/family-points";
import { cn } from "@/lib/utils";
import { addFamilyPoints, deleteFamilyPoints } from "@/server/family-points-actions";

type Kind = "earn" | "spend";

export function FamilyPoints({
  entries,
  prefill,
}: {
  entries: FpEntry[];
  /** Desde un plan: gastar ese coste con ese motivo. */
  prefill?: { planId: string; reason: string; amount: number } | null;
}) {
  const toast = useTachoToast();
  const [error, setError] = useState<string | null>(null);
  const undo = useUndoableDelete(setError);
  const [pending, startTransition] = useTransition();
  const [kind, setKind] = useState<Kind>(prefill ? "spend" : "earn");
  const [amount, setAmount] = useState(prefill ? String(prefill.amount) : "1");
  const [reason, setReason] = useState(prefill?.reason ?? "");
  const [planId, setPlanId] = useState(prefill?.planId ?? null);
  const visible = entries.filter((e) => !undo.hidden.has(e.id));
  const balance = fpBalance(visible);

  function submit(input: { amount: string; reason: string; kind: Kind }) {
    startTransition(async () => {
      const r = await addFamilyPoints({ ...input, planId });
      setError(r.ok ? null : r.message);
      if (r.ok) {
        toast("savedToast");
        setReason("");
        setAmount("1");
        setPlanId(null);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6 md:max-w-2xl">
      <section
        aria-label="Saldo"
        className="flex items-center gap-4 rounded-3xl border bg-linear-to-br from-going/20 via-maybe/15 to-card p-5"
      >
        <span className="text-5xl" aria-hidden>
          {balance > 0 ? "🙂" : balance < 0 ? "😬" : "😐"}
        </span>
        <div>
          <p className="text-sm text-muted-foreground">Tu saldo</p>
          <p className="text-4xl font-extrabold tabular-nums" data-testid="fp-balance">
            {balance} FP
          </p>
        </div>
      </section>

      <section aria-labelledby="fp-earn" className="flex flex-col gap-2">
        <h2 id="fp-earn" className="font-bold">
          Sumar rápido
        </h2>
        <ul className="flex flex-wrap gap-2">
          {FP_EARN_PRESETS.map((p) => (
            <li key={p.reason}>
              <button
                type="button"
                disabled={pending}
                onClick={() => submit({ amount: String(p.delta), reason: p.reason, kind: "earn" })}
                className="flex items-center gap-1.5 rounded-full border bg-card px-3 py-2 text-sm font-medium transition-transform hover:bg-secondary/60 motion-safe:active:scale-95"
              >
                <span aria-hidden>{p.emoji}</span>
                {p.reason}
                <span className="font-bold text-going">+{p.delta}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <form
        aria-label="Apuntar puntos"
        className="flex flex-col gap-3 rounded-2xl border bg-card p-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit({ amount, reason, kind });
        }}
      >
        <Segmented
          label="Sumar o gastar"
          value={kind}
          options={[
            { value: "earn", label: "Sumar" },
            { value: "spend", label: "Gastar" },
          ]}
          onChange={setKind}
        />
        <div className="flex gap-3">
          <div className="flex w-24 flex-col gap-1.5">
            <Label htmlFor="fp-amount">Puntos</Label>
            <Input
              id="fp-amount"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="fp-reason">Motivo</Label>
            <Input
              id="fp-reason"
              value={reason}
              maxLength={120}
              placeholder={
                kind === "earn" ? "Me quedo con los niños el sábado" : "Cena con la cuadrilla"
              }
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </div>
        <Button type="submit" disabled={pending} className="w-fit">
          {pending ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : kind === "earn" ? (
            <Plus aria-hidden />
          ) : (
            <Minus aria-hidden />
          )}
          {kind === "earn" ? "Sumar puntos" : "Gastar puntos"}
        </Button>
      </form>

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}

      {visible.length ? (
        <section aria-labelledby="fp-history" className="flex flex-col gap-2">
          <h2 id="fp-history" className="font-bold">
            Historial
          </h2>
          <ul className="flex flex-col divide-y rounded-2xl border bg-card" aria-label="Apuntes">
            {visible.map((e) => (
              <li key={e.id} className="flex items-center gap-3 px-3 py-2.5">
                <span
                  className={cn(
                    "w-12 shrink-0 text-right font-bold tabular-nums",
                    e.delta > 0 ? "text-going" : "text-destructive",
                  )}
                >
                  {e.delta > 0 ? `+${e.delta}` : e.delta}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{e.reason}</span>
                  <span className="block text-xs text-muted-foreground">
                    {formatPlanDate(e.createdAt, { short: true })}
                  </span>
                </span>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Quitar ${e.reason}`}
                  onClick={() => undo.remove(e.id, e.reason, () => deleteFamilyPoints(e.id))}
                >
                  <X aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
