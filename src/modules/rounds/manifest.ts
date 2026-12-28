import { Beer } from "lucide-react";

import type { ModuleManifest } from "../types";

export const roundsManifest: ModuleManifest = {
  key: "rounds",
  name: "Turnos de ronda",
  icon: Beer,
  description: "Quién ha pagado cada ronda y a quién le toca la siguiente.",
  phase: 3,
  defaultConfig: {},
};
