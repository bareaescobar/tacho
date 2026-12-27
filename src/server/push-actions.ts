"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

export type PushActionResult = { ok: true } | { ok: false; message: string };

const subscriptionSchema = z.object({
  endpoint: z.url().startsWith("https://").max(1000),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

/** Guarda la suscripción push de este navegador para el usuario actual. */
export async function savePushSubscription(
  subscription: unknown,
  userAgent: string,
): Promise<PushActionResult> {
  const parsed = subscriptionSchema.safeParse(subscription);
  if (!parsed.success) return { ok: false, message: "Suscripción no válida." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("save_push_subscription", {
    p_endpoint: parsed.data.endpoint,
    p_p256dh: parsed.data.keys.p256dh,
    p_auth: parsed.data.keys.auth,
    p_user_agent: userAgent.slice(0, 300),
  });
  if (error) {
    console.error("[push] save_push_subscription:", error);
    return { ok: false, message: "No hemos podido activar los avisos. Inténtalo otra vez." };
  }
  revalidatePath("/perfil");
  return { ok: true };
}

export async function deletePushSubscription(endpoint: string): Promise<PushActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_push_subscription", { p_endpoint: endpoint });
  if (error) {
    console.error("[push] delete_push_subscription:", error);
    return { ok: false, message: "No hemos podido desactivar los avisos." };
  }
  revalidatePath("/perfil");
  return { ok: true };
}

const prefsSchema = z.object({
  invites: z.boolean(),
  drops: z.boolean(),
  changes: z.boolean(),
  reminders: z.boolean(),
  after_plan: z.boolean(),
  reminder_when: z.enum(["both", "day_before", "two_hours"]),
});
export type NotificationPrefs = z.infer<typeof prefsSchema>;

export async function saveNotificationPrefs(prefs: NotificationPrefs): Promise<PushActionResult> {
  const parsed = prefsSchema.safeParse(prefs);
  if (!parsed.success) return { ok: false, message: "Preferencias no válidas." };
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_notification_prefs", {
    p_invites: parsed.data.invites,
    p_drops: parsed.data.drops,
    p_changes: parsed.data.changes,
    p_reminders: parsed.data.reminders,
    p_after_plan: parsed.data.after_plan,
    p_reminder_when: parsed.data.reminder_when,
  });
  if (error) {
    console.error("[push] set_notification_prefs:", error);
    return { ok: false, message: "No hemos podido guardar tus preferencias." };
  }
  revalidatePath("/perfil");
  return { ok: true };
}
