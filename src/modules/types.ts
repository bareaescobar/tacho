import type { LucideIcon } from "lucide-react";

import type { ModuleKey } from "@/lib/plans/templates";

/** Manifiesto de un módulo (PLAN.md §5). */
export type ModuleManifest = {
  key: ModuleKey;
  /** "Quién trae qué" */
  name: string;
  icon: LucideIcon;
  /** Una línea, tono cercano. */
  description: string;
  phase: 1 | 2 | 3;
  defaultConfig: Record<string, unknown>;
};
