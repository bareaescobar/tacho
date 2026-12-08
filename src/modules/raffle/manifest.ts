import { Dices } from "lucide-react";

import type { ModuleManifest } from "../types";

export const raffleManifest: ModuleManifest = {
  key: "raffle",
  name: "Ruleta",
  icon: Dices,
  description: "¿Quién conduce? ¿Quién paga la ronda? Sorteos y equipos al azar, sin trampas.",
  phase: 2,
  defaultConfig: {},
};
