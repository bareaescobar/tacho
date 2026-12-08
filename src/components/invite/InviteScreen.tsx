import { CalendarDays, MapPin, Navigation } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { MiniMap } from "@/components/plan/MiniMap";
import { KeyInfoIcon } from "@/components/plan/KeyInfoIcon";
import { PlanStatusBadge } from "@/components/plan/PlanStatusBadge";
import { Tacho } from "@/components/tacho/Tacho";
import { TachoSays } from "@/components/tacho/TachoSays";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/config/app";
import { formatPlanDate } from "@/lib/dates";
import { mapLinks } from "@/lib/maps";
import { acceptsResponses, RSVP_PERSON_LABEL, type PlanStatus } from "@/lib/plans/status";
import { getSession } from "@/server/auth";
import { getInvite } from "@/server/invites";
import { sayLine } from "@/server/voice";

import { InviteResponseForm } from "./InviteResponseForm";

/** Metadatos y Open Graph para que la vista previa en WhatsApp quede bonita. */
export async function inviteMetadata(token: string): Promise<Metadata> {
  const invite = await getInvite(token);
  if (!invite) return { title: "Invitación", robots: { index: false } };
  const title = `${invite.plan.emoji ?? "✨"} ${invite.plan.title}`;
  const description = [
    formatPlanDate(invite.plan.starts_at, { allDay: invite.plan.all_day }),
    invite.place?.name,
    "¿Te apuntas?",
  ]
    .filter(Boolean)
    .join(" · ");
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website", siteName: APP_NAME, locale: "es_ES" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export async function InviteScreen({ token, path }: { token: string; path: string }) {
  const [invite, { user }] = await Promise.all([getInvite(token), getSession()]);
  const loginHref = `/entrar?next=${encodeURIComponent(path)}`;

  if (!invite) {
    return (
      <Shell>
        <TachoSays
          pose="piensa"
          action={
            <Button asChild size="lg">
              <Link href="/">Ir a {APP_NAME}</Link>
            </Button>
          }
        >
          {await sayLine("planNotFound")}
        </TachoSays>
      </Shell>
    );
  }

  // Ya estoy en el plan: directo a la ficha.
  if (user && invite.my_participant_id) redirect(`/plan/${invite.plan.id}`);

  const { plan, place } = invite;
  const status = plan.status as PlanStatus;
  const open = acceptsResponses(status);
  const takenByOther =
    invite.kind === "personal" && invite.invitee?.claimed && !invite.invitee.is_me;
  const hello = await sayLine(status === "cancelled" ? "planCancelledBanner" : "inviteHello");
  const links = place
    ? mapLinks({
        name: place.name,
        address: place.address,
        lat: place.lat,
        lng: place.lng,
        mapsUrl: place.maps_url,
      })
    : null;
  const going = invite.people.filter((p) => p.rsvp === "going" || p.rsvp === "partial");

  return (
    <Shell>
      <div className="flex items-center gap-3">
        <Tacho pose={status === "cancelled" ? "triste" : "saluda"} size="md" decorative priority />
        <p className="rounded-2xl border bg-card px-4 py-3 text-base font-medium text-balance text-card-foreground shadow-sm">
          {invite.organizer ? (
            <span className="mb-1 block text-sm text-muted-foreground">
              {invite.organizer} te invita
            </span>
          ) : null}
          {hello}
        </p>
      </div>

      <article className="flex flex-col gap-4 rounded-3xl border bg-card p-5 text-card-foreground shadow-sm">
        <header className="flex items-start gap-4">
          <span
            className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-secondary text-3xl"
            aria-hidden
          >
            {plan.emoji ?? "✨"}
          </span>
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-balance">{plan.title}</h1>
            <div className="flex flex-wrap items-center gap-2">
              <PlanStatusBadge status={plan.status} />
              <span className="flex items-center gap-1.5 font-semibold">
                <CalendarDays className="size-5 text-primary" aria-hidden />
                {formatPlanDate(plan.starts_at, { allDay: plan.all_day })}
              </span>
            </div>
          </div>
        </header>

        {place && links ? (
          <section
            aria-label="Lugar"
            className="flex flex-col gap-3 rounded-2xl bg-secondary/60 p-3"
          >
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0">
                <p className="font-bold">{place.name}</p>
                {place.address ? (
                  <p className="text-sm text-muted-foreground">{place.address}</p>
                ) : null}
                {place.notes ? <p className="text-sm">{place.notes}</p> : null}
              </div>
            </div>
            {place.lat !== null && place.lng !== null && links ? (
              <MiniMap lat={place.lat} lng={place.lng} name={place.name} href={links.google} />
            ) : null}
            <div className="grid grid-cols-3 gap-2">
              <Button asChild variant="outline" size="sm">
                <a href={links.google} target="_blank" rel="noopener noreferrer">
                  <Navigation aria-hidden />
                  Google
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={links.apple} target="_blank" rel="noopener noreferrer">
                  Apple
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href={links.waze} target="_blank" rel="noopener noreferrer">
                  Waze
                </a>
              </Button>
            </div>
          </section>
        ) : null}

        {invite.key_info.length > 0 ? (
          <ul aria-label="Info clave" className="flex flex-col gap-2">
            {invite.key_info.map((k, i) => (
              <li key={i} className="flex items-center gap-2 text-sm">
                <KeyInfoIcon name={k.icon ?? "pin"} className="size-4 shrink-0 text-primary" />
                <span className="text-muted-foreground">{k.label}:</span>
                <span className="font-semibold">{k.value}</span>
              </li>
            ))}
          </ul>
        ) : null}

        <section aria-label="Quién va" className="flex flex-col gap-1">
          <p className="text-sm font-bold">
            {going.length === 0
              ? "Todavía no ha confirmado nadie."
              : `Van ${going.length}: ${going.map((p) => p.name).join(", ")}`}
          </p>
          <p className="text-xs text-muted-foreground">
            {invite.people
              .map((p) => `${p.name} (${RSVP_PERSON_LABEL[p.rsvp].toLowerCase()})`)
              .join(" · ")}
          </p>
        </section>

        {plan.whatsapp_group_url ? (
          <Button asChild variant="outline">
            <a href={plan.whatsapp_group_url} target="_blank" rel="noopener noreferrer">
              Abrir grupo de WhatsApp
            </a>
          </Button>
        ) : null}
      </article>

      {open ? (
        <section
          aria-label="¿Vas?"
          className="rounded-3xl border bg-card p-5 text-card-foreground shadow-sm"
        >
          {takenByOther ? (
            <div className="flex flex-col gap-3">
              <p>
                Esta invitación ya la está usando otra persona. Si eres tú, entra con tu cuenta; si
                no, pide tu propio enlace a quien organiza.
              </p>
              <Button asChild variant="outline" className="w-fit">
                <Link href={loginHref}>Entrar</Link>
              </Button>
            </div>
          ) : (
            <InviteResponseForm
              token={token}
              kind={invite.kind}
              inviteeName={invite.invitee?.name ?? null}
              pendingPeople={invite.people
                .filter((p) => !p.claimed)
                .map((p) => ({ id: p.id, name: p.name }))}
              loginHref={loginHref}
            />
          )}
        </section>
      ) : null}

      {!user ? (
        <p className="text-center text-sm text-muted-foreground">
          ¿Ya tienes cuenta?{" "}
          <Link href={loginHref} className="font-semibold text-primary underline">
            Entra
          </Link>{" "}
          y responde desde tus planes.
        </p>
      ) : null}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-tiles px-4 pt-safe pb-safe">
      <div className="flex w-full max-w-lg flex-col gap-5 py-8">{children}</div>
    </main>
  );
}
