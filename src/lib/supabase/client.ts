import { createBrowserClient } from "@supabase/ssr";

import { requireSupabaseEnv } from "./env";
import type { Database } from "./types";

/** Cliente de Supabase para componentes de cliente. */
export function createClient() {
  const { url, publishableKey } = requireSupabaseEnv();
  return createBrowserClient<Database>(url, publishableKey);
}
