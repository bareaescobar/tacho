"use server";

import { revalidatePath } from "next/cache";

import { getModule } from "@/modules/registry";
import { createClient } from "@/lib/supabase/server";

export type ModuleResult = { ok: true } | { ok: false; message: string };

/** Instalar o quitar un módulo del plan (quien organiza). */
export async function setModuleInstalled(
  planId: string,
  moduleKey: string,
  installed: boolean,
): Promise<ModuleResult> {
  if (!getModule(moduleKey)) return { ok: false, message: "Ese módulo no existe." };
  const supabase = await createClient();
  const { error } = installed
    ? await supabase.rpc("add_module", { p_plan_id: planId, p_module_key: moduleKey })
    : await supabase.rpc("remove_module", { p_plan_id: planId, p_module_key: moduleKey });
  if (error) {
    console.error("[modules]", error);
    return { ok: false, message: "No hemos podido cambiar los módulos. Inténtalo otra vez." };
  }
  revalidatePath(`/plan/${planId}`);
  revalidatePath(`/plan/${planId}/modulos`);
  return { ok: true };
}
