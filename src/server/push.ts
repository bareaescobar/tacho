import "server-only";

import { createClient } from "@/lib/supabase/server";

import type { NotificationPrefs } from "./push-actions";

export const DEFAULT_PREFS: NotificationPrefs = {
  invites: true,
  drops: true,
  changes: true,
  reminders: true,
  after_plan: true,
};

/** Preferencias de avisos del usuario actual (todo activado si no hay fila). */
export async function getNotificationPrefs(): Promise<NotificationPrefs> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("notification_prefs")
    .select("invites, drops, changes, reminders, after_plan")
    .maybeSingle();
  if (error) console.error("[push] Preferencias:", error);
  return data ?? DEFAULT_PREFS;
}
