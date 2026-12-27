"use client";

import { Check, Loader2, Plus, Undo2, Wallet, X } from "lucide-react";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { formatEuros, type SplitMode, type Transfer } from "@/lib/expenses";
import { cn } from "@/lib/utils";

import { useTachoToast } from "@/components/feedback/useTachoToast";
import { useUndoableDelete } from "@/components/feedback/useUndoableDelete";
import type { VoiceKey } from "@/content/voice/es";

import { addExpense, deleteExpense, settleDebt, undoSettlement } from "./actions";
import type { ExpenseView, SettlementView } from "./data";

type Person = { id: string; name: string; attending: boolean };

const MODES = [
  { value: "equal", label: "Iguales" },
  { value: "shares", label: "Por partes" },
  { value: "amounts", label: "Importes" },
] as const;

/** Gastos del plan (PLAN.md §6.9). */
export function ExpensesCard({
  planId,
  people,
  myParticipantId,
  myUserId,
  isOrganizer,
  canEdit,
  expenses,
  settlements,
  transfers,
  myBalance,
  totalCents,
  summaryHref,
  initialDescription,
}: {
  planId: string;
  people: Person[];
  myParticipantId: string | null;
  myUserId: string | null;
  isOrganizer: boolean;
  canEdit: boolean;
  expenses: ExpenseView[];
  settlements: SettlementView[];
  transfers: Transfer[];
  myBalance: number;
  totalCents: number;
  summaryHref: string;
  initialDescription?: string;
}) {
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const name = (id: string) => (id === myParticipantId ? "Tú" : (nameOf.get(id) ?? "Alguien"));
  const [pending, startTransition] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(!!initialDescription);

  const toast = useTachoToast();
  const undo = useUndoableDelete(setError);
  const run = (key: string, fn: () => Promise<{ ok: boolean; message?: string }>, done: VoiceKey) =>
    startTransition(async () => {
      setBusy(key);
      const r = await fn();
      setError(r.ok ? null : (r.message ?? "Ojú, algo ha fallado. ¿Lo intentamos otra vez?"));
      if (r.ok) toast(done);
      setBusy(null);
    });

  return (
    <section
      id="gastos"
      aria-labelledby="expenses-title"
      className="flex scroll-mt-24 flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Wallet className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="expenses-title" className="font-bold">
            Gastos
          </h2>
          <p className="text-xs text-muted-foreground">
            {expenses.length ? `Total ${formatEuros(totalCents)}` : "Nada apuntado todavía"}
          </p>
        </div>
      </header>

      {myParticipantId && expenses.length ? (
        <p
          className={cn(
            "rounded-xl px-3 py-2 text-sm font-semibold",
            myBalance > 0 && "bg-going/10 text-going",
            myBalance < 0 && "bg-destructive/10 text-destructive",
            myBalance === 0 && "bg-muted text-muted-foreground",
          )}
        >
          {myBalance > 0
            ? `Te deben ${formatEuros(myBalance)}`
            : myBalance < 0
              ? `Debes ${formatEuros(-myBalance)}`
              : "Estás en paz"}
        </p>
      ) : null}

      {transfers.length ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold">Para quedar en paz</h3>
          <ul className="flex flex-col gap-2" aria-label="Transferencias">
            {transfers.map((t) => {
              const key = `${t.from}>${t.to}`;
              const canSettle =
                canEdit && (isOrganizer || t.from === myParticipantId || t.to === myParticipantId);
              return (
                <li key={key} className="flex flex-wrap items-center gap-2 rounded-xl border p-2.5">
                  <span className="min-w-[9rem] flex-1 basis-36 text-sm">
                    <strong>{name(t.from)}</strong> → <strong>{name(t.to)}</strong>
                    <span className="block font-semibold tabular-nums">
                      {formatEuros(t.amountCents)}
                    </span>
                  </span>
                  {canSettle ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      aria-label={`Pagado: ${name(t.from)} a ${name(t.to)}`}
                      onClick={() =>
                        run(
                          key,
                          () => settleDebt(planId, t.from, t.to, t.amountCents),
                          "debtSettledToast",
                        )
                      }
                    >
                      {busy === key ? (
                        <Loader2 className="animate-spin" aria-hidden />
                      ) : (
                        <Check aria-hidden />
                      )}
                      Pagado
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : expenses.length ? (
        <p className="text-sm font-medium text-going">✅ Estáis en paz.</p>
      ) : null}

      {expenses.length || settlements.length ? (
        <details className="group rounded-xl border">
          <summary className="cursor-pointer list-none p-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            Ver gastos ({expenses.length})
          </summary>
          <ul className="flex flex-col divide-y border-t" aria-label="Gastos apuntados">
            {expenses
              .filter((e) => !undo.hidden.has(e.id))
              .map((e) => {
                const canDelete = canEdit && (isOrganizer || e.createdBy === myUserId);
                return (
                  <li key={e.id} className="flex items-center gap-2 p-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {e.description}{" "}
                        <span className="font-normal tabular-nums">
                          · {formatEuros(e.amountCents)}
                        </span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Pagó {name(e.paidBy)} · entre {e.splits.length}
                      </p>
                    </div>
                    {canDelete ? (
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        disabled={pending}
                        aria-label={`Quitar gasto ${e.description}`}
                        onClick={() =>
                          undo.remove(e.id, e.description, () => deleteExpense(planId, e.id))
                        }
                      >
                        {busy === e.id ? (
                          <Loader2 className="animate-spin" aria-hidden />
                        ) : (
                          <X aria-hidden />
                        )}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            {settlements.map((s) => (
              <li
                key={s.id}
                className="flex items-center gap-2 p-2.5 text-sm text-muted-foreground"
              >
                <span className="min-w-0 flex-1">
                  ✅ {name(s.from)} pagó {formatEuros(s.amountCents)} a {name(s.to)}
                </span>
                {canEdit && (isOrganizer || s.createdBy === myUserId) ? (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    disabled={pending}
                    aria-label="Deshacer pago"
                    onClick={() => run(s.id, () => undoSettlement(planId, s.id), "removedToast")}
                  >
                    <Undo2 aria-hidden />
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {canEdit ? (
        formOpen ? (
          <ExpenseForm
            people={people}
            myParticipantId={myParticipantId}
            initialDescription={initialDescription}
            onCancel={() => setFormOpen(false)}
            onSubmit={(input) =>
              new Promise<boolean>((resolve) =>
                startTransition(async () => {
                  const r = await addExpense(planId, input);
                  setError(r.ok ? null : r.message);
                  if (r.ok) {
                    setFormOpen(false);
                    toast("expenseSavedToast");
                  }
                  resolve(r.ok);
                }),
              )
            }
            pending={pending}
          />
        ) : (
          <>
            {myParticipantId ? (
              <QuickExpense
                pending={pending}
                onSubmit={(amount, description) =>
                  new Promise<boolean>((resolve) =>
                    startTransition(async () => {
                      const attending = people.filter((p) => p.attending).map((p) => p.id);
                      const r = await addExpense(planId, {
                        description: description || "Gasto",
                        amount,
                        paidBy: myParticipantId,
                        mode: "equal",
                        among: attending.length ? attending : people.map((p) => p.id),
                      });
                      setError(r.ok ? null : r.message);
                      if (r.ok) toast("expenseSavedToast");
                      resolve(r.ok);
                    }),
                  )
                }
              />
            ) : null}
            <Button type="button" variant="outline" onClick={() => setFormOpen(true)}>
              <Plus aria-hidden />
              Añadir gasto con más detalle
            </Button>
          </>
        )
      ) : null}

      {expenses.length ? (
        <Button asChild variant="ghost" size="sm" className="w-fit">
          <a href={summaryHref} target="_blank" rel="noreferrer">
            Enviar resumen al grupo
          </a>
        </Button>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}

/** «Pagué X»: lo pago yo y se reparte a partes iguales entre los que van. */
function QuickExpense({
  pending,
  onSubmit,
}: {
  pending: boolean;
  onSubmit: (amount: string, description: string) => Promise<boolean>;
}) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  return (
    <form
      aria-label="Gasto rápido"
      className="flex flex-wrap items-end gap-2 rounded-xl bg-secondary/50 p-2.5"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await onSubmit(amount, description)) {
          setAmount("");
          setDescription("");
        }
      }}
    >
      <div className="flex w-28 flex-col gap-1">
        <Label htmlFor="quick-amount" className="text-xs">
          Pagué (€)
        </Label>
        <Input
          id="quick-amount"
          inputMode="decimal"
          placeholder="12,50"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </div>
      <div className="flex min-w-32 flex-1 flex-col gap-1">
        <Label htmlFor="quick-description" className="text-xs">
          En qué (opcional)
        </Label>
        <Input
          id="quick-description"
          placeholder="Cañas, gasolina…"
          maxLength={80}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <Button type="submit" disabled={pending || !amount.trim()}>
        Apuntar
      </Button>
      <p className="w-full text-xs text-muted-foreground">
        Se reparte a partes iguales entre los que van.
      </p>
    </form>
  );
}

function ExpenseForm({
  people,
  myParticipantId,
  initialDescription,
  onSubmit,
  onCancel,
  pending,
}: {
  people: Person[];
  myParticipantId: string | null;
  initialDescription?: string;
  onSubmit: (input: Parameters<typeof addExpense>[1]) => Promise<boolean>;
  onCancel: () => void;
  pending: boolean;
}) {
  const attending = people.filter((p) => p.attending).map((p) => p.id);
  const [description, setDescription] = useState(initialDescription ?? "");
  const [amount, setAmount] = useState("");
  const [paidBy, setPaidBy] = useState(myParticipantId ?? people[0]?.id ?? "");
  const [mode, setMode] = useState<SplitMode>("equal");
  const [among, setAmong] = useState<string[]>(
    attending.length ? attending : people.map((p) => p.id),
  );
  const [shares, setShares] = useState<Record<string, number>>(
    Object.fromEntries(
      people.map((p) => [p.id, attending.includes(p.id) || !attending.length ? 1 : 0]),
    ),
  );
  const [amounts, setAmounts] = useState<Record<string, string>>({});

  return (
    <form
      className="flex flex-col gap-3 rounded-xl border p-3"
      aria-label="Nuevo gasto"
      onSubmit={(e) => {
        e.preventDefault();
        void onSubmit({ description, amount, paidBy, mode, among, shares, amounts });
      }}
    >
      <div className="flex flex-wrap gap-2">
        <div className="flex min-w-40 flex-[2] flex-col gap-1">
          <Label htmlFor="exp-desc">Concepto</Label>
          <Input
            id="exp-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Carbón, pista, cena…"
            maxLength={80}
          />
        </div>
        <div className="flex min-w-24 flex-1 flex-col gap-1">
          <Label htmlFor="exp-amount">Importe (€)</Label>
          <Input
            id="exp-amount"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="12,50"
          />
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <Label htmlFor="exp-paid">Pagó</Label>
        <select
          id="exp-paid"
          value={paidBy}
          onChange={(e) => setPaidBy(e.target.value)}
          className="h-11 rounded-xl border bg-background px-3 text-base"
        >
          {people.map((p) => (
            <option key={p.id} value={p.id}>
              {p.id === myParticipantId ? `${p.name} (tú)` : p.name}
            </option>
          ))}
        </select>
      </div>
      <Segmented label="Cómo se divide" value={mode} options={MODES} onChange={setMode} />
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1 text-sm font-medium">Entre quién</legend>
        {people.map((p) => (
          <div key={p.id} className="flex items-center gap-2">
            {mode === "equal" ? (
              <label className="flex min-h-10 flex-1 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-5 accent-primary"
                  checked={among.includes(p.id)}
                  onChange={(e) =>
                    setAmong((l) => (e.target.checked ? [...l, p.id] : l.filter((x) => x !== p.id)))
                  }
                />
                {p.name}
              </label>
            ) : (
              <>
                <label htmlFor={`exp-${mode}-${p.id}`} className="flex-1 text-sm">
                  {p.name}
                </label>
                {mode === "shares" ? (
                  <Input
                    id={`exp-shares-${p.id}`}
                    type="number"
                    min={0}
                    max={99}
                    className="w-20"
                    aria-label={`Partes de ${p.name}`}
                    value={shares[p.id] ?? 0}
                    onChange={(e) =>
                      setShares((s) => ({
                        ...s,
                        [p.id]: Math.max(0, Math.min(99, Number(e.target.value) || 0)),
                      }))
                    }
                  />
                ) : (
                  <Input
                    id={`exp-amounts-${p.id}`}
                    inputMode="decimal"
                    className="w-24"
                    placeholder="0,00"
                    aria-label={`Importe de ${p.name}`}
                    value={amounts[p.id] ?? ""}
                    onChange={(e) => setAmounts((a) => ({ ...a, [p.id]: e.target.value }))}
                  />
                )}
              </>
            )}
          </div>
        ))}
      </fieldset>
      <div className="flex gap-2">
        <Button type="submit" disabled={pending || !description.trim() || !amount.trim()}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
          Guardar gasto
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
