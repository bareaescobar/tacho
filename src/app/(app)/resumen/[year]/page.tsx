import { Share2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { PageHeader } from "@/components/layout/PageHeader";
import { PlantonToggle } from "@/components/recap/PlantonToggle";
import { Tacho } from "@/components/tacho/Tacho";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { formatPlanDate } from "@/lib/dates";
import { ratingFace } from "@/lib/diary";
import { madridYear, MONTH_NAMES } from "@/lib/recap";
import { cn } from "@/lib/utils";
import { whatsappLink, yearRecapMessage } from "@/lib/whatsapp/messages";
import { getRecap } from "@/server/recap";
import { sayLine } from "@/server/voice";

export async function generateMetadata({
  params,
}: PageProps<"/resumen/[year]">): Promise<Metadata> {
  return { title: `Tu ${(await params).year} en Tacho` };
}

const TONES = [
  "from-primary/25 via-maybe/20 to-card",
  "from-azulejo/25 via-going/15 to-card",
  "from-going/25 via-maybe/20 to-card",
  "from-maybe/30 via-primary/15 to-card",
];

function Slide({
  i,
  label,
  children,
  className,
}: {
  i: number;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <li
      aria-label={label}
      className={cn(
        "flex min-h-72 w-[82%] shrink-0 snap-center flex-col justify-between gap-4 rounded-3xl border bg-linear-to-br p-6 text-card-foreground shadow-sm motion-safe:animate-rise md:w-auto",
        TONES[i % TONES.length],
        className,
      )}
      style={{ animationDelay: `${Math.min(i, 6) * 70}ms` }}
    >
      {children}
    </li>
  );
}

const Big = ({ children }: { children: ReactNode }) => (
  <p className="text-5xl font-extrabold tracking-tight text-primary md:text-6xl">{children}</p>
);

/** Resumen del año (H21): personal y de cada cuadrilla. */
export default async function RecapPage({ params }: PageProps<"/resumen/[year]">) {
  const year = Number((await params).year);
  const now = new Date();
  if (!Number.isInteger(year) || year < 2024 || year > madridYear(now.toISOString())) notFound();

  const [data, intro, empty, plantonRaw] = await Promise.all([
    getRecap(year, now),
    sayLine("recapIntro"),
    sayLine("recapEmpty"),
    sayLine("recapPlanton"),
  ]);
  if (!data) notFound();
  const r = data.me;
  const maxMonth = Math.max(1, ...r.months);
  const share = whatsappLink(
    yearRecapMessage({
      year,
      total: r.total,
      topPlace: r.topPlace?.name,
      topPerson: r.topPeople[0]?.name,
      topEmoji: r.topEmoji?.name,
    }),
  );

  let i = 0;
  return (
    <>
      <PageHeader title={`Tu ${year} en Tacho`} back={{ href: "/", label: "Volver a Planes" }} />

      {r.total === 0 ? (
        <TachoSays pose="duerme" className="py-10">
          {empty}
        </TachoSays>
      ) : (
        <ol
          aria-label={`Resumen de ${year}`}
          className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 xl:grid-cols-3"
        >
          <Slide i={i++} label="Presentación">
            <span className="motion-safe:animate-float">
              <Tacho pose="celebra" size="lg" decorative />
            </span>
            <p className="text-xl font-bold text-balance">{intro}</p>
          </Slide>

          <Slide i={i++} label="Planes">
            <p className="text-lg font-semibold">Este año has ido a</p>
            <Big>{r.total}</Big>
            <p className="text-lg font-semibold">
              {r.total === 1 ? "plan" : "planes"}
              {r.organized > 0 ? ` (y ${r.organized} los organizaste tú 💪)` : ""}
            </p>
          </Slide>

          {r.busiestMonth ? (
            <Slide i={i++} label="Mes estrella">
              <p className="text-lg font-semibold">Tu mes más movido</p>
              <Big>
                <span className="capitalize">{MONTH_NAMES[r.busiestMonth.month]}</span>
              </Big>
              <div className="flex h-16 items-end gap-1" aria-hidden>
                {r.months.map((n, m) => (
                  <span
                    key={m}
                    className={cn(
                      "flex-1 rounded-t-sm",
                      m === r.busiestMonth!.month ? "bg-primary" : "bg-foreground/15",
                    )}
                    style={{ height: `${Math.max(6, (n / maxMonth) * 100)}%` }}
                  />
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                {r.busiestMonth.count} planes en {MONTH_NAMES[r.busiestMonth.month]}
              </p>
            </Slide>
          ) : null}

          {r.topPeople.length > 0 ? (
            <Slide i={i++} label="Tu gente">
              <p className="text-lg font-semibold">Con quien más has quedado</p>
              <ol className="flex flex-col gap-2">
                {r.topPeople.map((p, n) => (
                  <li key={p.name} className="flex items-center gap-3 text-xl font-bold">
                    <span aria-hidden>{["🥇", "🥈", "🥉"][n]}</span>
                    <span className="flex-1">{p.name}</span>
                    <span className="text-base font-medium text-muted-foreground">
                      {p.count} {p.count === 1 ? "plan" : "planes"}
                    </span>
                  </li>
                ))}
              </ol>
              <p className="text-sm text-muted-foreground">
                En total, {r.peopleCount} {r.peopleCount === 1 ? "persona" : "personas"} distintas.
              </p>
            </Slide>
          ) : null}

          {r.topPlace ? (
            <Slide i={i++} label="Sitio estrella">
              <p className="text-lg font-semibold">Tu sitio estrella</p>
              <p className="text-4xl font-extrabold text-balance text-primary">
                📍 {r.topPlace.name}
              </p>
              <p className="text-sm text-muted-foreground">
                {r.topPlace.count} {r.topPlace.count === 1 ? "vez" : "veces"}. Ya deberían ponerte
                una placa.
              </p>
            </Slide>
          ) : null}

          {r.topEmoji ? (
            <Slide i={i++} label="Tu tipo de plan">
              <p className="text-lg font-semibold">Lo que más te ha tirado</p>
              <p className="text-7xl motion-safe:animate-wiggle" aria-hidden>
                {r.topEmoji.name}
              </p>
              <p className="text-sm text-muted-foreground">
                {r.topEmoji.count} planes con este emoji.
              </p>
            </Slide>
          ) : null}

          {r.first && r.last ? (
            <Slide i={i++} label="Primero y último">
              <p className="text-lg font-semibold">Abriste el año con</p>
              <Link href={`/plan/${r.first.id}`} className="text-2xl font-bold hover:underline">
                {r.first.emoji ?? "✨"} {r.first.title}
              </Link>
              <p className="text-sm text-muted-foreground">
                {formatPlanDate(r.first.startsAt, { now })}
              </p>
              {r.last.id !== r.first.id ? (
                <>
                  <p className="text-lg font-semibold">y el último fue</p>
                  <Link href={`/plan/${r.last.id}`} className="text-2xl font-bold hover:underline">
                    {r.last.emoji ?? "✨"} {r.last.title}
                  </Link>
                </>
              ) : null}
            </Slide>
          ) : null}

          {r.photos > 0 || r.avgRating !== null ? (
            <Slide i={i++} label="Recuerdos">
              <p className="text-lg font-semibold">Recuerdos</p>
              {r.photos > 0 ? (
                <p className="text-3xl font-extrabold">📸 {r.photos} fotos subidas</p>
              ) : null}
              {r.avgRating !== null ? (
                <p className="text-2xl font-bold">
                  <span aria-hidden>{ratingFace(Math.round(r.avgRating))?.emoji} </span>
                  Nota media de tus planes: {r.avgRating.toLocaleString("es-ES")}
                </p>
              ) : null}
              <p className="text-xs text-muted-foreground">Tus valoraciones solo las ves tú.</p>
            </Slide>
          ) : null}

          {r.myDrops > 0 ? (
            <Slide i={i++} label="Plantones">
              <p className="text-6xl" aria-hidden>
                🙈
              </p>
              <p className="text-xl font-bold text-balance">
                {plantonRaw.replace("{n}", String(r.myDrops))}
              </p>
              <p className="text-xs text-muted-foreground">Esto solo lo ves tú.</p>
            </Slide>
          ) : null}

          <Slide i={i++} label="Compartir" className="items-start">
            <p className="text-xl font-bold text-balance">¿Lo compartes con tu gente?</p>
            <Button asChild size="lg">
              <a href={share} target="_blank" rel="noreferrer">
                <Share2 aria-hidden />
                Compartir por WhatsApp
              </a>
            </Button>
            <Button asChild variant="outline">
              <Link href="/nuevo">Montar el primer plan del año que viene</Link>
            </Button>
          </Slide>
        </ol>
      )}

      {data.crews.length > 0 ? (
        <section aria-labelledby="recap-crews" className="mt-8 flex flex-col gap-3 md:max-w-3xl">
          <h2 id="recap-crews" className="text-lg font-bold">
            Tus cuadrillas en {year}
          </h2>
          <ul className="flex flex-col gap-3 md:grid md:grid-cols-2">
            {data.crews.map((c) => (
              <li
                key={c.crewId}
                className="flex flex-col gap-2 rounded-3xl border bg-card p-4 text-card-foreground"
                aria-label={c.name}
              >
                <p className="text-lg font-bold">
                  {c.emoji ?? "👥"} {c.name}
                </p>
                <p className="text-sm">
                  {c.total === 0
                    ? "Este año no habéis quedado con la cuadrilla en Tacho."
                    : `${c.total} ${c.total === 1 ? "plan" : "planes"} juntos`}
                </p>
                {c.topPlace ? (
                  <p className="text-sm">📍 Sitio estrella: {c.topPlace.name}</p>
                ) : null}
                {c.neverMisses ? (
                  <p className="text-sm">
                    ⭐ Nunca falla: <strong>{c.neverMisses.name}</strong> ({c.neverMisses.count})
                  </p>
                ) : null}
                {c.planton ? (
                  <p className="text-sm">
                    🏆 Premio Plantón: <strong>{c.planton.name}</strong> ({c.planton.count}{" "}
                    {c.planton.count === 1 ? "caída" : "caídas"})
                  </p>
                ) : null}
                {c.amAdmin ? <PlantonToggle crewId={c.crewId} enabled={c.plantonAward} /> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
