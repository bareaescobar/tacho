import { getGiftPot } from "./data";
import { GiftPotCard, type GiftPotPerson } from "./PlanCard";

export async function GiftPotSection(props: {
  planId: string;
  title: string;
  people: (GiftPotPerson & { userId: string | null })[];
  canEdit: boolean;
  planLink: string;
}) {
  const userOf = new Map(props.people.map((p) => [p.id, p.userId]));
  const pot = await getGiftPot(props.planId, (id) => userOf.get(id) ?? null);
  // A quien cumple no se le enseña nada: ni que existe el bote.
  if (pot.hidden) return null;
  const people = props.people.map(({ id, name, rsvp, isMe }) => ({ id, name, rsvp, isMe }));
  return <GiftPotCard {...props} people={people} pot={pot} />;
}
