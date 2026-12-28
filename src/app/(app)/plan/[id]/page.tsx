import {
  CalendarDays,
  ChevronDown,
  MapPin,
  Pencil,
  Plus,
  Repeat,
  Sparkles,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { CopyButton } from "@/components/CopyButton";
import { InvitePanel } from "@/components/plan/InvitePanel";
import { Attendance } from "@/components/plan/Attendance";
import { KeyInfoSection } from "@/components/plan/KeyInfoSection";
import { OfficialPlaceCard } from "@/components/plan/OfficialPlaceCard";
import { OtherPlaces } from "@/components/plan/OtherPlaces";
import { Itinerary } from "@/components/plan/Itinerary";
import { format } from "date-fns";
import { PlanHistory } from "@/components/plan/PlanHistory";
import { PlanLiveUpdates } from "@/components/plan/PlanLiveUpdates";
import { FinishPlanButton } from "@/components/plan/FinishPlanButton";
import { ReviewCard } from "@/components/diary/ReviewCard";
import { PhotosSection } from "@/components/photos/PhotosSection";
import { PlanOrganizerActions } from "@/components/plan/PlanOrganizerActions";
import { PollsSection } from "@/components/poll/PollsSection";
import { PlanStatusBadge } from "@/components/plan/PlanStatusBadge";
import { RsvpPanel } from "@/components/plan/RsvpPanel";
import { CapacityCard } from "@/components/plan/CapacityCard";
import { BlockAction } from "@/components/plan/BlockAction";
import { BlockCard, PlanBlock } from "@/components/plan/PlanBlock";
import { capacity, capacityLabel } from "@/lib/sport";
import { buildWhatsAppMessage, whatsappLink } from "@/lib/whatsapp/messages";
import { WhatsAppGroupCard } from "@/components/plan/WhatsAppGroupCard";
import { TachoSays } from "@/components/tacho/TachoSays";
import { TachoTip } from "@/components/tacho/TachoTip";
import { BackButton } from "@/components/layout/BackButton";
import { planTipKey } from "@/lib/plans/tips";
import { Button } from "@/components/ui/button";
import { formatPlanDate, inMadrid, madridDateKey, recentChangeLabel } from "@/lib/dates";
import { planPermissions } from "@/lib/plans/manage";
import { planSummaryText } from "@/lib/plans/summary";
import { getTemplate } from "@/lib/plans/templates";
import {
  acceptsResponses,
  attendanceSummary,
  hasStarted,
  type PlanStatus,
} from "@/lib/plans/status";
import { getSession } from "@/server/auth";
import { getInviteLinks } from "@/server/invites";
import { getMyReview } from "@/server/diary";
import { getMyCrews } from "@/server/crews";
import { getPlanDetail } from "@/server/plans";
import { getPlanPolls } from "@/server/polls";
import { getPlanPhotos } from "@/server/photos";
import { getPlanModules } from "@/server/modules";
import { BringListSection } from "@/modules/bring-list/PlanSection";
import { ExpensesSection } from "@/modules/expenses/PlanSection";
import { RaffleSection } from "@/modules/raffle/PlanSection";
import { fpCost, fpHint } from "@/lib/family-points";
import { GiftPotSection } from "@/modules/gift-pot/PlanSection";
import { PlaylistSection } from "@/modules/playlist/PlanSection";
import { PorrasSection } from "@/modules/porras/PlanSection";
import { QuotesSection } from "@/modules/quotes/PlanSection";
import { RoundsSection } from "@/modules/rounds/PlanSection";
import { TimeCapsuleSection } from "@/modules/time-capsule/PlanSection";
import { getFamilyPoints } from "@/server/family-points";
import { SecretSantaSection } from "@/modules/secret-santa/PlanSection";
import { CarRidesSection } from "@/modules/car-rides/PlanSection";
import { getSiteUrl } from "@/server/site";
import { sayLine } from "@/server/voice";

export async function generateMetadata({ params }: PageProps<"/plan/[id]">): Promise<Metadata> {
  const { id } = await params;
  const detail = await getPlanDetail(id);
  return { title: detail ? `${detail.plan.emoji ?? ""} ${detail.plan.title}`.trim() : "Plan" };
}

export default async function PlanPage({ params, searchParams }: PageProps<"/plan/[id]">) {
  const { id } = await params;
  const { nuevo, invitar, respondido, gasto, anadir } = await searchParams;
  const detail = await getPlanDetail(id);

  if (!detail) {
    return (
      <div className="flex flex-col items-center py-16">
        <TachoSays
          pose="piensa"
          action={
            <Button asChild size="lg">
              <Link href="/">Ir al inicio</Link>
            </Button>
          }
        >
          {await sayLine("planNotFound")}
        </TachoSays>
      </div>
    );
  }

  const { plan, participants, me, events, places, keyInfo } = detail;
  const [
    created,
    going,
    maybe,
    notGoing,
    cancelledLine,
    respondedLine,
    inviteHint,
    { user },
    siteUrl,
  ] = await Promise.all([
    sayLine("planCreated"),
    sayLine("rsvpGoing"),
    sayLine("rsvpMaybe"),
    sayLine("rsvpNotGoing"),
    sayLine("planCancelledBanner"),
    sayLine("inviteResponded"),
    sayLine("inviteSendHint"),
    getSession(),
    getSiteUrl(),
  ]);
  const status = plan.status as PlanStatus;
  const open = acceptsResponses(status);
  const permissions = planPermissions(me?.role ?? null, plan.created_by === user?.id, status);
  const isOrganizer = !!me && me.role !== "guest";
  const official = places.find((p) => p.is_official) ?? null;
  const done = status === "done";
  const started = hasStarted(plan.starts_at, status);
  const tipKey = planTipKey({ status, startsAt: plan.starts_at, hasPlace: !!official });
  const [links, polls, modules, myReview, howWasIt, myCrews, photoList, fp] = await Promise.all([
    isOrganizer ? getInviteLinks(plan.id) : null,
    getPlanPolls(plan.id),
    getPlanModules(plan.id),
    done && me ? getMyReview(plan.id) : null,
    done && me ? sayLine("howWasIt") : "",
    plan.crew_id ? getMyCrews() : [],
    getPlanPhotos(plan.id),
    me && open ? getFamilyPoints() : null,
  ]);
  // Family points: solo si ya los usas (los tuyos, privados).
  const fpLine = fp?.entries.length ? fpHint(fpCost(plan.template_key), fp.balance) : null;
  const tipLine = tipKey ? await sayLine(tipKey) : null;
  const crew = myCrews.find((c) => c.id === plan.crew_id) ?? null;
  const photos = (
    <PhotosSection
      planId={plan.id}
      myUserId={user?.id ?? null}
      isOrganizer={isOrganizer}
      canUpload={!!me && status !== "cancelled"}
      highlight={done}
      hideWhenEmpty={!done && anadir !== "fotos"}
    />
  );
  // Con el plan hecho, quien organiza aún puede añadir frases o la cápsula del tiempo.
  const modulePeople = participants.map((p) => ({
    id: p.id,
    name: p.name,
    rsvp: p.rsvp,
    isMe: p.isMe,
  }));
  const moduleProps = {
    planId: plan.id,
    people: modulePeople,
    canEdit: !!me && status !== "cancelled",
    isOrganizer,
  };
  const canAdd = !!me && (open || (done && isOrganizer));
  const extrasEmpty =
    ![
      "bring_list",
      "raffle",
      "car_rides",
      "secret_santa",
      "gift_pot",
      "playlist",
      "porras",
      "quotes",
      "time_capsule",
      "rounds",
    ].some((k) => modules.includes(k)) &&
    !polls.some((p) => p.kind === "generic") &&
    keyInfo.length === 0 &&
    photoList.length === 0 &&
    !anadir;
  const people = participants.map((p) => ({ id: p.id, name: p.name }));
  const peopleRsvp = participants.map((p) => ({
    id: p.id,
    name: p.name,
    attending: p.rsvp === "going" || p.rsvp === "partial",
  }));
  const shareLink = links ? `${siteUrl}/p/${links.shareToken}` : null;
  const messagePlan = {
    title: plan.title,
    emoji: plan.emoji,
    startsAt: plan.starts_at,
    allDay: plan.all_day,
    place: official
      ? {
          name: official.name,
          address: official.address,
          lat: official.lat,
          lng: official.lng,
          mapsUrl: official.maps_url,
        }
      : null,
    whatsappGroupUrl: plan.whatsapp_group_url,
  };
  const stops = places
    .filter((p) => !p.is_official && p.kind === "stop")
    .map((p) => ({
      id: p.id,
      name: p.name,
      address: p.address,
      lat: p.lat,
      lng: p.lng,
      mapsUrl: p.maps_url,
      time: p.visit_at ? format(inMadrid(p.visit_at), "HH:mm") : null,
      mine: p.created_by === user?.id && open,
    }));
  const otherPlaces = places.filter((p) => !p.is_official && p.kind !== "stop");
  const seats = capacity(participants, plan.max_participants);
  const showSeats = !!seats || (plan.template_key === "sport" && isOrganizer && open);
  const mySubIndex = seats && me ? seats.substitutes.indexOf(me.id) : -1;
  const seatHint = !seats
    ? null
    : mySubIndex >= 0
      ? `Estás de suplente (n.º ${mySubIndex + 1}). Si alguien se cae, entras tú.`
      : seats.full && me && me.rsvp !== "going" && me.rsvp !== "partial"
        ? "Está completo: si dices que vas, entras de suplente."
        : null;
  const missingMessageUrl =
    seats && seats.missing > 0 && shareLink
      ? whatsappLink(
          buildWhatsAppMessage("missing", messagePlan, {
            link: shareLink,
            missing: { count: seats.missing, max: seats.max, playing: seats.playing },
          }),
        )
      : null;
  const openDatePoll = polls.some((p) => p.kind === "date" && !p.isClosed);
  const pollProps = {
    planId: plan.id,
    polls,
    people,
    myParticipantId: me?.id ?? null,
    isOrganizer,
    open,
    messagePlan,
    shareLink,
  };
  const summary = planSummaryText({
    title: plan.title,
    emoji: plan.emoji,
    startsAt: plan.starts_at,
    allDay: plan.all_day,
    place: official
      ? {
          name: official.name,
          address: official.address,
          lat: official.lat,
          lng: official.lng,
          mapsUrl: official.maps_url,
          notes: official.notes,
        }
      : null,
    keyInfo,
  });

  return (
    <div className="flex flex-col gap-6 pt-4 md:pt-8">
      {me ? <PlanLiveUpdates planId={plan.id} /> : null}
      <div className="-mb-3 flex items-center justify-between gap-2">
        <BackButton
          href={done ? "/diario" : "/"}
          label={done ? "al diario" : "a mis planes"}
          className="-ml-2"
        />
        {permissions.canEdit || permissions.canEditMemory ? (
          <Button asChild variant="outline" size="sm">
            <Link href={`/plan/${plan.id}/${permissions.canEdit ? "editar" : "recuerdo"}`}>
              <Pencil aria-hidden />
              {permissions.canEdit ? "Editar" : "Editar recuerdo"}
            </Link>
          </Button>
        ) : null}
      </div>

      {status === "cancelled" ? (
        <TachoSays
          pose="triste"
          size="md"
          layout="inline"
          className="rounded-3xl border border-destructive/40 bg-card p-4"
        >
          {cancelledLine}
        </TachoSays>
      ) : nuevo && open ? (
        <TachoSays
          pose="celebra"
          size="md"
          layout="inline"
          className="rounded-3xl bg-tiles p-4"
          action={
            <div className="flex flex-wrap gap-2">
              {isOrganizer ? (
                <Button asChild>
                  <a href="#invitar">
                    <UserPlus aria-hidden />
                    Invitar a la gente
                  </a>
                </Button>
              ) : null}
              {isOrganizer && !plan.starts_at ? (
                <Button asChild variant="outline">
                  <Link href={`/plan/${plan.id}/votacion?tipo=fecha`}>Que voten la fecha</Link>
                </Button>
              ) : null}
              <Button asChild variant="outline">
                <Link href="/">Ir a mis planes</Link>
              </Button>
            </div>
          }
        >
          {created}
        </TachoSays>
      ) : respondido && open ? (
        <TachoSays pose="celebra" size="md" layout="inline" className="rounded-3xl bg-tiles p-4">
          {respondedLine}
        </TachoSays>
      ) : null}

      <header className="flex items-start gap-4">
        <span
          className="flex size-16 shrink-0 items-center justify-center rounded-3xl bg-linear-to-br from-primary/25 via-maybe/20 to-azulejo/20 text-4xl shadow-sm ring-1 ring-border motion-safe:animate-wiggle md:size-20 md:text-5xl"
          aria-hidden
        >
          {plan.emoji ?? "✨"}
        </span>
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight text-balance md:text-3xl">
            {plan.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <PlanStatusBadge status={plan.status} />
            {crew ? (
              <Link
                href={`/personas/cuadrilla/${crew.id}`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-secondary px-3 text-sm font-semibold text-secondary-foreground hover:bg-secondary/80"
              >
                <span aria-hidden>{crew.emoji || "🫂"}</span>
                {crew.name}
              </Link>
            ) : null}
          </div>
        </div>
      </header>

      {me && open ? (
        <section aria-label="Tu respuesta">
          <RsvpPanel
            planId={plan.id}
            rsvp={me.rsvp}
            note={me.rsvpNote}
            lines={{ going, maybe, notGoing }}
            seatHint={seatHint}
          />
          {fpLine ? (
            <Link
              href={`/puntos?plan=${plan.id}`}
              className="mt-2 inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1.5 text-sm font-medium hover:bg-secondary/60"
            >
              <span aria-hidden>⚖️</span> {fpLine}
            </Link>
          ) : null}
        </section>
      ) : null}
      {tipLine && !nuevo && !respondido ? <TachoTip>{tipLine}</TachoTip> : null}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          {done && me ? <ReviewCard planId={plan.id} initial={myReview} intro={howWasIt} /> : null}
          {done ? photos : null}

          <PlanBlock
            id="cuando"
            icon={CalendarDays}
            label="Cuándo"
            action={
              permissions.canEdit ? (
                <BlockAction href={`/plan/${plan.id}/editar`} label="Cambiar cuándo" />
              ) : null
            }
          >
            <BlockCard>
              <p className="text-lg font-bold">
                {formatPlanDate(plan.starts_at, { allDay: plan.all_day })}
              </p>
              {!plan.starts_at && isOrganizer && open && !openDatePoll ? (
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" size="sm">
                    <Link href={`/plan/${plan.id}/editar`}>Elegir fecha</Link>
                  </Button>
                  <Button asChild size="sm">
                    <Link href={`/plan/${plan.id}/votacion?tipo=fecha`}>Que voten</Link>
                  </Button>
                </div>
              ) : null}
            </BlockCard>
            <PollsSection
              {...pollProps}
              kinds={["date"]}
              create={[]}
              heading={null}
              sectionId="votaciones-fecha"
            />
          </PlanBlock>

          <PlanBlock id="donde" icon={MapPin} label="Dónde">
            <OfficialPlaceCard
              planId={plan.id}
              place={official}
              changedLabel={recentChangeLabel(plan.place_changed_at)}
              canAdd={!!me && open}
              isOrganizer={isOrganizer}
            />
            {stops.length > 0 ? (
              <Itinerary
                planId={plan.id}
                stops={stops}
                isOrganizer={isOrganizer && open}
                planDay={plan.starts_at ? madridDateKey(plan.starts_at) : null}
              />
            ) : null}
            <OtherPlaces
              planId={plan.id}
              places={otherPlaces}
              myUserId={user?.id ?? ""}
              isOrganizer={isOrganizer && open}
              canAdd={!!me && open}
              hasOfficial={!!official}
            />
            <PollsSection
              {...pollProps}
              kinds={["place"]}
              create={["place"]}
              heading={null}
              sectionId="votaciones-sitio"
            />
          </PlanBlock>

          <PlanBlock
            id="quien"
            icon={Users}
            label="Quién"
            action={
              isOrganizer && open ? (
                <BlockAction href={`/plan/${plan.id}/personas`} label="Añadir personas" />
              ) : null
            }
          >
            <BlockCard>
              <p className="font-semibold">{attendanceSummary(participants)}</p>
              {showSeats ? (
                <CapacityCard
                  planId={plan.id}
                  max={plan.max_participants}
                  label={seats ? capacityLabel(seats) : null}
                  missing={seats?.missing ?? 0}
                  missingMessageUrl={open ? missingMessageUrl : null}
                  canEdit={isOrganizer && open}
                />
              ) : null}
              <Attendance participants={participants} />
            </BlockCard>
            {links && shareLink && open ? (
              <details
                id="invitar"
                open={!!(nuevo || invitar)}
                className="group scroll-mt-24 rounded-2xl border bg-card text-card-foreground"
              >
                <summary className="flex min-h-12 cursor-pointer list-none items-center gap-3 p-4 font-bold [&::-webkit-details-marker]:hidden">
                  <UserPlus className="size-5 text-primary" aria-hidden />
                  <span className="flex-1">Invitar por WhatsApp</span>
                  <ChevronDown
                    className="size-5 text-muted-foreground transition-transform group-open:rotate-180"
                    aria-hidden
                  />
                </summary>
                <div className="flex flex-col gap-4 px-4 pb-4">
                  <InvitePanel
                    plan={messagePlan}
                    shareLink={shareLink}
                    hint={inviteHint}
                    people={links.people
                      .filter((p) => p.id !== me?.id)
                      .map((p) => ({
                        id: p.id,
                        name: p.name,
                        phone: p.phone,
                        link: `${siteUrl}/i/${p.inviteToken}`,
                        rsvp: p.rsvp,
                        claimed: p.claimed,
                      }))}
                  />
                </div>
              </details>
            ) : null}
            {open ? (
              <WhatsAppGroupCard
                planId={plan.id}
                plan={messagePlan}
                groupUrl={plan.whatsapp_group_url}
                isOrganizer={isOrganizer}
                infoLink={shareLink ?? `${siteUrl}/plan/${plan.id}`}
                placeChanged={!!recentChangeLabel(plan.place_changed_at)}
              />
            ) : null}
          </PlanBlock>
        </div>

        <aside className="flex flex-col gap-6" aria-label="Más del plan">
          {modules.includes("expenses") ? (
            <PlanBlock id="gastos" icon={Wallet} label="Gastos">
              <ExpensesSection
                planId={plan.id}
                people={peopleRsvp}
                myParticipantId={me?.id ?? null}
                myUserId={user?.id ?? null}
                isOrganizer={isOrganizer}
                canEdit={!!me && status !== "cancelled"}
                messagePlan={messagePlan}
                planLink={`${siteUrl}/plan/${plan.id}`}
                initialDescription={typeof gasto === "string" ? gasto.slice(0, 80) : undefined}
              />
            </PlanBlock>
          ) : null}

          <PlanBlock id="extras" icon={Sparkles} label="Extras">
            {extrasEmpty ? (
              <p className="rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
                Gastos, quién trae qué, sorteo, coches, votaciones, fotos… Añádelo cuando haga
                falta.
              </p>
            ) : null}
            {modules.includes("bring_list") ? (
              <BringListSection
                planId={plan.id}
                templateKey={plan.template_key}
                people={people}
                myParticipantId={me?.id ?? null}
                myUserId={user?.id ?? null}
                isOrganizer={isOrganizer}
                open={open}
                expensesEnabled={modules.includes("expenses") && status !== "cancelled"}
              />
            ) : null}
            {modules.includes("secret_santa") ? (
              <SecretSantaSection
                planId={plan.id}
                title={plan.title}
                people={participants.map((p) => ({
                  id: p.id,
                  name: p.name,
                  userId: p.userId,
                  rsvp: p.rsvp,
                  isMe: p.isMe,
                }))}
                isOrganizer={isOrganizer}
                canEdit={!!me && status !== "cancelled"}
                planLink={shareLink ?? `${siteUrl}/plan/${plan.id}`}
              />
            ) : null}
            {modules.includes("gift_pot") ? (
              <GiftPotSection
                planId={plan.id}
                title={plan.title}
                people={participants.map((p) => ({
                  id: p.id,
                  name: p.name,
                  userId: p.userId,
                  rsvp: p.rsvp,
                  isMe: p.isMe,
                }))}
                canEdit={!!me && status !== "cancelled"}
                planLink={`${siteUrl}/plan/${plan.id}`}
              />
            ) : null}
            {modules.includes("playlist") ? <PlaylistSection {...moduleProps} /> : null}
            {modules.includes("rounds") ? (
              <RoundsSection planId={plan.id} people={modulePeople} canEdit={moduleProps.canEdit} />
            ) : null}
            {modules.includes("porras") ? <PorrasSection {...moduleProps} /> : null}
            {modules.includes("quotes") ? <QuotesSection {...moduleProps} /> : null}
            {modules.includes("time_capsule") ? <TimeCapsuleSection {...moduleProps} /> : null}
            {modules.includes("raffle") ? (
              <RaffleSection
                planId={plan.id}
                people={peopleRsvp}
                canEdit={!!me && status !== "cancelled"}
                messagePlan={messagePlan}
                planLink={`${siteUrl}/plan/${plan.id}`}
              />
            ) : null}
            {modules.includes("car_rides") ? (
              <CarRidesSection
                planId={plan.id}
                people={peopleRsvp}
                myParticipantId={me?.id ?? null}
                isOrganizer={isOrganizer}
                canEdit={!!me && open}
                startsAt={plan.starts_at}
                messagePlan={messagePlan}
                planLink={`${siteUrl}/plan/${plan.id}`}
              />
            ) : null}
            <PollsSection {...pollProps} kinds={["generic"]} create={[]} heading={null} />
            <KeyInfoSection
              key={anadir === "dato" ? "dato" : "info"}
              planId={plan.id}
              items={keyInfo}
              canEdit={isOrganizer && open}
              suggestions={getTemplate(plan.template_key).keyInfo ?? []}
              startOpen={anadir === "dato"}
            />
            {done ? null : photos}
            {canAdd ? (
              <Button asChild variant="outline" className="w-full border-dashed">
                <Link href={`/plan/${plan.id}/modulos`}>
                  <Plus aria-hidden />
                  Añadir al plan
                </Link>
              </Button>
            ) : null}
          </PlanBlock>

          {isOrganizer && started && open ? <FinishPlanButton planId={plan.id} /> : null}
          {me && user && !user.isAnonymous ? (
            <Button asChild variant={done ? "default" : "outline"} className="w-full">
              <Link href={`/nuevo?repetir=${plan.id}`}>
                <Repeat aria-hidden />
                {done ? "Repetir este plan" : "Repetir plan"}
              </Link>
            </Button>
          ) : null}
          <div className="flex flex-col gap-2">
            <PlanHistory events={events} />
            <CopyButton
              variant="ghost"
              size="sm"
              className="w-fit"
              text={summary}
              label="Copiar resumen del plan"
              copiedLabel="Resumen copiado"
            />
          </div>
          <PlanOrganizerActions planId={plan.id} title={plan.title} permissions={permissions} />
        </aside>
      </div>
    </div>
  );
}
