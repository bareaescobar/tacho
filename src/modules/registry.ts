import { getTemplate, type ModuleKey, type TemplateKey } from "@/lib/plans/templates";

import { bringListManifest } from "./bring-list/manifest";
import { carRidesManifest } from "./car-rides/manifest";
import { expensesManifest } from "./expenses/manifest";
import { giftPotManifest } from "./gift-pot/manifest";
import { raffleManifest } from "./raffle/manifest";
import { secretSantaManifest } from "./secret-santa/manifest";
import type { ModuleManifest } from "./types";

/**
 * Módulos disponibles (PLAN.md §5). Cada hito añade los suyos aquí y en la
 * lista de `add_module` de la base de datos.
 */
export const MODULES: readonly ModuleManifest[] = [
  bringListManifest,
  expensesManifest,
  raffleManifest,
  carRidesManifest,
  secretSantaManifest,
  giftPotManifest,
];

const BY_KEY = new Map(MODULES.map((m) => [m.key, m]));

export function getModule(key: string): ModuleManifest | null {
  return BY_KEY.get(key as ModuleKey) ?? null;
}

/** Módulos de la plantilla que ya existen (los demás llegarán en otros hitos). */
export function templateModules(templateKey: TemplateKey | string | null): ModuleKey[] {
  return getTemplate(templateKey).modules.filter((k) => BY_KEY.has(k));
}
