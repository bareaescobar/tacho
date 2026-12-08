import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getModule } from "@/modules/registry";

/** Claves de los módulos activos del plan, en orden. */
export async function getPlanModules(planId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("plan_modules")
    .select("module_key")
    .eq("plan_id", planId)
    .eq("enabled", true)
    .order("sort_order");
  if (error) {
    console.error("[modules] Módulos:", error);
    return [];
  }
  return data.map((m) => m.module_key).filter((k) => getModule(k));
}
