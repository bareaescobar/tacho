import { getTemplate, type ModuleKey, type TemplateKey } from "@/lib/plans/templates";

import { bringListManifest } from "./bring-list/manifest";
import { carRidesManifest } from "./car-rides/manifest";
import { expensesManifest } from "./expenses/manifest";
import { giftPotManifest } from "./gift-pot/manifest";
import { playlistManifest } from "./playlist/manifest";
import { porrasManifest } from "./porras/manifest";
import { quotesManifest } from "./quotes/manifest";
import { raffleManifest } from "./raffle/manifest";
import { roundsManifest } from "./rounds/manifest";
import { secretSantaManifest } from "./secret-santa/manifest";
import { timeCapsuleManifest } from "./time-capsule/manifest";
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
  playlistManifest,
  porrasManifest,
  roundsManifest,
  quotesManifest,
  timeCapsuleManifest,
];

/** Herramientas que también se pueden añadir con el plan ya hecho. */
export const AFTER_PLAN_MODULES: readonly string[] = ["quotes", "time_capsule"];

const BY_KEY = new Map(MODULES.map((m) => [m.key, m]));

export function getModule(key: string): ModuleManifest | null {
  return BY_KEY.get(key as ModuleKey) ?? null;
}

/** Módulos de la plantilla que ya existen (los demás llegarán en otros hitos). */
export function templateModules(templateKey: TemplateKey | string | null): ModuleKey[] {
  return getTemplate(templateKey).modules.filter((k) => BY_KEY.has(k));
}
