import { PiggyBank } from "lucide-react";

import type { ModuleManifest } from "../types";

export const giftPotManifest: ModuleManifest = {
  key: "gift_pot",
  name: "Bote regalo",
  icon: PiggyBank,
  description:
    "Regalo entre todos: cuánto toca, quién lo recoge y quién ha pagado. El del cumple no lo ve.",
  phase: 3,
  defaultConfig: {},
};
