import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getSession } from "@/server/auth";

/** Datos para los primeros pasos de Inicio. `null` = no se enseñan (invitado sin cuenta). */
export async function getFirstStepsData(): Promise<{
  myPlanId: string | null;
  invited: boolean;
} | null> {
  const { user } = await getSession();
  if (!user || user.isAnonymous) return null;
  const supabase = await createClient();
  const { data: plans, error } = await supabase
    .from("plans")
    .select("id")
    .eq("created_by", user.id)
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) {
    console.error("[first-steps] planes:", error);
    return null;
  }
  const ids = (plans ?? []).map((p) => p.id);
  if (!ids.length) return { myPlanId: null, invited: false };
  const { count, error: e2 } = await supabase
    .from("plan_participants")
    .select("id", { count: "exact", head: true })
    .in("plan_id", ids)
    .or(`user_id.is.null,user_id.neq.${user.id}`);
  if (e2) console.error("[first-steps] invitados:", e2);
  return { myPlanId: ids[0], invited: (count ?? 0) > 0 };
}
