import type { Metadata } from "next";

import { CreatePlanFlow } from "@/components/plan/create/CreatePlanFlow";
import { parseDay } from "@/lib/calendar";
import { madridDateKey } from "@/lib/dates";
import { repeatDraft } from "@/lib/plans/repeat";
import { emptyDraft, type PlanDraft } from "@/components/plan/create/draft";
import { getMyCrews } from "@/server/crews";
import { getKnownPeople, getPastGuests, getPlanDetail } from "@/server/plans";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Nuevo plan" };

/**
 * Crear plan (PLAN.md §6.1): un solo modo, en dos pasos. `?cuadrilla=`,
 * `?con=` y `?fecha=` llegan ya rellenos; `?repetir=` copia un plan anterior.
 */
export default async function NewPlanPage({ searchParams }: PageProps<"/nuevo">) {
  const { cuadrilla, con, fecha, repetir } = await searchParams;
  const [known, myCrews, pastGuests, what, rest, source] = await Promise.all([
    getKnownPeople(),
    getMyCrews(),
    getPastGuests(),
    sayLine("tipNewPlan"),
    sayLine("newPlanRest"),
    typeof repetir === "string" ? getPlanDetail(repetir) : null,
  ]);
  const today = madridDateKey(new Date());
  const asked = parseDay(fecha);
  const initialDate = asked && asked >= today ? asked : undefined;
  const crews = myCrews.map((c) => ({
    id: c.id,
    name: c.name,
    emoji: c.emoji,
    memberIds: c.members.filter((m) => !m.isMe).map((m) => m.userId),
    guests: c.guests.map((g) => ({ name: g.name, phone: g.phone })),
  }));
  const initialCrewId = typeof cuadrilla === "string" ? cuadrilla : undefined;
  // "Nuevo plan con X" desde su ficha: solo si es alguien conocido.
  const initialMemberId =
    typeof con === "string" && known.some((k) => k.id === con) ? con : undefined;

  let repeat: { draft: PlanDraft; place: { name: string; address: string } } | undefined;
  if (source) {
    const official = source.places.find((p) => p.is_official) ?? null;
    const r = repeatDraft({
      plan: source.plan,
      participants: source.participants,
      officialPlace: official ? { name: official.name, address: official.address } : null,
    });
    const knownIds = new Set(known.map((k) => k.id));
    const phones = new Map(pastGuests.map((g) => [g.name, g.phone]));
    repeat = {
      draft: {
        ...emptyDraft(r.templateKey),
        title: r.title,
        when: "undecided",
        time: r.time,
        // Solo gente que puedo volver a invitar.
        members: r.members.filter((id) => knownIds.has(id)),
        guests: r.guestNames.map((name) => ({ name, phone: phones.get(name) ?? null })),
        crewId: r.crewId && crews.some((c) => c.id === r.crewId) ? r.crewId : null,
        capacity: r.capacity,
      },
      place: r.place,
    };
  }

  return (
    <CreatePlanFlow
      key={repeat ? `repetir-${repetir}` : "nuevo"}
      repeat={repeat}
      known={known}
      today={today}
      crews={crews}
      initialCrewId={initialCrewId}
      initialMemberId={initialMemberId}
      initialDate={initialDate}
      pastGuests={pastGuests}
      tacho={{ what, rest }}
    />
  );
}
