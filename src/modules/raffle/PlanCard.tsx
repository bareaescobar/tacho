"use client";

import { Dices, Loader2, Share2, ShieldCheck, ShieldX } from "lucide-react";
import { useRef, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { formatPlanDate } from "@/lib/dates";
import { RAFFLE_PRESETS, verifyRaffle } from "@/lib/raffle";
import { cn } from "@/lib/utils";
import { buildWhatsAppMessage, whatsappLink, type MessagePlan } from "@/lib/whatsapp/messages";

import { drawRaffle } from "./actions";
import type { RaffleView } from "./data";

type Person = { id: string; name: string; attending: boolean };

const KINDS = [
  { value: "pick", label: "Una persona" },
  { value: "teams", label: "Equipos" },
] as const;

const SPIN_MS = 2800;

/** Ruleta y equipos (PLAN.md §6.10). */
export function RaffleCard({
  planId,
  people,
  canEdit,
  raffles,
  messagePlan,
  planLink,
}: {
  planId: string;
  people: Person[];
  canEdit: boolean;
  raffles: RaffleView[];
  messagePlan: MessagePlan;
  planLink: string;
}) {
  const nameOf = new Map(people.map((p) => [p.id, p.name]));
  const name = (id: string | null) => (id ? (nameOf.get(id) ?? "Alguien") : "—");
  const attending = people.filter((p) => p.attending).map((p) => p.id);

  const [title, setTitle] = useState<string>(RAFFLE_PRESETS[0]);
  const [kind, setKind] = useState<"pick" | "teams">("pick");
  const [teamCount, setTeamCount] = useState(2);
  const [candidates, setCandidates] = useState<string[]>(
    attending.length >= 2 ? attending : people.map((p) => p.id),
  );
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [spinning, setSpinning] = useState<string | null>(null);
  const [revealId, setRevealId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [verified, setVerified] = useState<Record<string, boolean>>({});

  function spin() {
    setError(null);
    startTransition(async () => {
      const r = await drawRaffle(planId, {
        title: kind === "teams" ? `Equipos (${teamCount})` : title,
        kind,
        candidates,
        teamCount,
      });
      if (!r.ok) {
        setError(r.message);
        return;
      }
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced) {
        setRevealId(r.id);
        return;
      }
      // Animación: los nombres pasan cada vez más despacio.
      const pool = candidates.map((id) => nameOf.get(id) ?? "…");
      let i = 0;
      let delay = 60;
      const start = Date.now();
      const tick = () => {
        setSpinning(pool[i++ % pool.length]);
        if (Date.now() - start < SPIN_MS) {
          delay = Math.min(delay * 1.12, 280);
          timer.current = setTimeout(tick, delay);
        } else {
          setSpinning(null);
          setRevealId(r.id);
        }
      };
      tick();
    });
  }

  const latest = raffles[0] ?? null;
  const shown = revealId && latest?.id === revealId ? latest : null;

  const shareHref = (r: RaffleView) =>
    whatsappLink(
      buildWhatsAppMessage("raffle", messagePlan, {
        link: planLink,
        raffle: {
          title: r.title,
          winner: r.kind === "pick" ? name(r.winnerId) : null,
          teams: r.teams?.map((t) => t.map((id) => name(id))) ?? null,
        },
      }),
    );

  return (
    <section
      aria-labelledby="raffle-title"
      className="flex flex-col gap-4 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Dices className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="raffle-title" className="font-bold">
            Ruleta
          </h2>
          <p className="text-xs text-muted-foreground">
            Sorteos guardados con su semilla: sin trampas.
          </p>
        </div>
      </header>

      {spinning ? (
        <div
          aria-live="off"
          className="flex h-24 items-center justify-center rounded-2xl bg-primary/10 text-2xl font-black text-primary"
        >
          <Dices className="mr-2 size-6 animate-spin" aria-hidden />
          {spinning}
        </div>
      ) : shown ? (
        <div
          role="status"
          className="flex flex-col items-center gap-1 rounded-2xl bg-primary/10 p-4 text-center"
        >
          <p className="text-sm text-muted-foreground">{shown.title}</p>
          {shown.kind === "pick" ? (
            <p className="text-2xl font-black text-primary">🎉 Le toca a {name(shown.winnerId)}</p>
          ) : (
            <div className="grid w-full grid-cols-2 gap-2 text-left">
              {shown.teams?.map((t, i) => (
                <div key={i} className="rounded-xl bg-card p-2">
                  <p className="text-xs font-bold text-primary">Equipo {i + 1}</p>
                  <p className="text-sm">{t.map((id) => name(id)).join(", ")}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {canEdit ? (
        <form
          className="flex flex-col gap-3"
          aria-label="Nuevo sorteo"
          onSubmit={(e) => {
            e.preventDefault();
            spin();
          }}
        >
          <Segmented label="Qué sorteamos" value={kind} options={KINDS} onChange={setKind} />
          {kind === "pick" ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="raffle-q">Pregunta</Label>
              <Input
                id="raffle-q"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={80}
              />
              <div className="flex flex-wrap gap-1.5">
                {RAFFLE_PRESETS.map((p) => (
                  <Button
                    key={p}
                    type="button"
                    size="sm"
                    variant={title === p ? "secondary" : "ghost"}
                    className="rounded-full"
                    onClick={() => setTitle(p)}
                  >
                    {p}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Label htmlFor="raffle-teams">Número de equipos</Label>
              <Input
                id="raffle-teams"
                type="number"
                min={2}
                max={6}
                className="w-20"
                value={teamCount}
                onChange={(e) =>
                  setTeamCount(Math.max(2, Math.min(6, Number(e.target.value) || 2)))
                }
              />
            </div>
          )}
          <fieldset className="flex flex-col gap-1">
            <legend className="mb-1 text-sm font-medium">Entran en el sorteo</legend>
            <div className="flex flex-wrap gap-1.5">
              {people.map((p) => {
                const on = candidates.includes(p.id);
                return (
                  <label
                    key={p.id}
                    className={cn(
                      "flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm",
                      on ? "border-primary bg-primary/10" : "opacity-70",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-primary"
                      checked={on}
                      onChange={(e) =>
                        setCandidates((l) =>
                          e.target.checked ? [...l, p.id] : l.filter((x) => x !== p.id),
                        )
                      }
                    />
                    {p.name}
                  </label>
                );
              })}
            </div>
          </fieldset>
          <Button type="submit" size="lg" disabled={pending || !!spinning || candidates.length < 2}>
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Dices aria-hidden />}
            {kind === "pick" ? "Girar la ruleta" : "Hacer equipos"}
          </Button>
        </form>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}

      {raffles.length ? (
        <details className="rounded-xl border">
          <summary className="cursor-pointer list-none p-2.5 text-sm font-semibold [&::-webkit-details-marker]:hidden">
            Sorteos anteriores ({raffles.length})
          </summary>
          <ul className="flex flex-col divide-y border-t" aria-label="Sorteos">
            {raffles.map((r) => (
              <li key={r.id} className="flex flex-col gap-1.5 p-2.5">
                <p className="text-sm font-semibold">{r.title}</p>
                <p className="text-sm">
                  {r.kind === "pick"
                    ? `Le tocó a ${name(r.winnerId)}`
                    : r.teams
                        ?.map((t, i) => `Equipo ${i + 1}: ${t.map((id) => name(id)).join(", ")}`)
                        .join(" · ")}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatPlanDate(r.createdAt)} · semilla {r.seed.slice(0, 8)}…
                </p>
                <div className="flex flex-wrap gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    aria-label={`Comprobar sorteo: ${r.title}`}
                    onClick={async () => {
                      const ok = await verifyRaffle(r);
                      setVerified((v) => ({ ...v, [r.id]: ok }));
                    }}
                  >
                    {verified[r.id] === false ? (
                      <ShieldX aria-hidden />
                    ) : (
                      <ShieldCheck aria-hidden />
                    )}
                    {verified[r.id] === undefined
                      ? "Comprobar"
                      : verified[r.id]
                        ? "Sorteo limpio"
                        : "No cuadra"}
                  </Button>
                  <Button asChild size="sm" variant="ghost">
                    <a href={shareHref(r)} target="_blank" rel="noreferrer">
                      <Share2 aria-hidden />
                      Compartir
                    </a>
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
