import { format } from "date-fns";

import { ridesLines, withoutRide } from "@/lib/car-rides";
import { inMadrid, madridDateKey } from "@/lib/dates";
import { buildWhatsAppMessage, whatsappLink, type MessagePlan } from "@/lib/whatsapp/messages";

import { getRides } from "./data";
import { CarRidesCard } from "./PlanCard";

export async function CarRidesSection(props: {
  planId: string;
  people: { id: string; name: string; attending: boolean }[];
  myParticipantId: string | null;
  isOrganizer: boolean;
  canEdit: boolean;
  startsAt: string | null;
  messagePlan: MessagePlan;
  planLink: string;
}) {
  const data = await getRides(props.planId);
  const rides = data.map((r) => ({
    id: r.id,
    driverId: r.driverId,
    seats: r.seats,
    from: r.from,
    time: r.departureAt ? format(inMadrid(r.departureAt), "HH:mm") : null,
    passengerIds: r.passengerIds,
  }));
  const nameOf = (id: string) => props.people.find((p) => p.id === id)?.name ?? "Alguien";
  const shareUrl = rides.length
    ? whatsappLink(
        buildWhatsAppMessage("rides", props.messagePlan, {
          link: props.planLink,
          rides: {
            lines: ridesLines(rides, nameOf),
            without: withoutRide(props.people, rides).map((p) => p.name),
          },
        }),
      )
    : null;
  return (
    <CarRidesCard
      planId={props.planId}
      people={props.people}
      rides={rides}
      myParticipantId={props.myParticipantId}
      isOrganizer={props.isOrganizer}
      canEdit={props.canEdit}
      planDay={props.startsAt ? madridDateKey(props.startsAt) : null}
      shareUrl={shareUrl}
    />
  );
}
