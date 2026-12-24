import type { Metadata } from "next";

import { CreatePlanFlow } from "@/components/plan/create/CreatePlanFlow";
import { parseDay } from "@/lib/calendar";
import { madridDateKey } from "@/lib/dates";
import { getMyCrews } from "@/server/crews";
import { getKnownPeople, getPastGuests } from "@/server/plans";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Nuevo plan" };

/**
 * Crear plan (PLAN.md §6.1): un solo modo, en dos pasos. `?cuadrilla=`,
 * `?con=` y `?fecha=` llegan ya rellenos.
 */
export default async function NewPlanPage({ searchParams }: PageProps<"/nuevo">) {
  const { cuadrilla, con, fecha } = await searchParams;
  const [known, myCrews, pastGuests, what, rest] = await Promise.all([
    getKnownPeople(),
    getMyCrews(),
    getPastGuests(),
    sayLine("tipNewPlan"),
    sayLine("newPlanRest"),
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

  return (
    <CreatePlanFlow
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
