import type { ModulePerson } from "../shared/types";
import { getPlaylist } from "./data";
import { PlaylistCard } from "./PlanCard";

export async function PlaylistSection(props: {
  planId: string;
  people: ModulePerson[];
  canEdit: boolean;
  isOrganizer: boolean;
}) {
  return <PlaylistCard {...props} songs={await getPlaylist(props.planId)} />;
}
