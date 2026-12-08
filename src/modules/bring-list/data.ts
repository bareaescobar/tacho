import "server-only";

import type { BringCategory } from "@/lib/bring";
import { createClient } from "@/lib/supabase/server";

export type BringItemView = {
  id: string;
  name: string;
  quantity: string | null;
  category: BringCategory;
  assignedParticipantId: string | null;
  isDone: boolean;
  createdBy: string | null;
};

export async function getBringItems(planId: string): Promise<BringItemView[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bring_items")
    .select("id, name, quantity, category, assigned_participant_id, is_done, created_by")
    .eq("plan_id", planId)
    .order("created_at");
  if (error) {
    console.error("[bring] Lista:", error);
    return [];
  }
  return data.map((i) => ({
    id: i.id,
    name: i.name,
    quantity: i.quantity,
    category: i.category as BringCategory,
    assignedParticipantId: i.assigned_participant_id,
    isDone: i.is_done,
    createdBy: i.created_by,
  }));
}
