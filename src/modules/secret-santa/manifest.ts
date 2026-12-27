import { Gift } from "lucide-react";

import type { ModuleManifest } from "../types";

export const secretSantaManifest: ModuleManifest = {
  key: "secret_santa",
  name: "Amigo invisible",
  icon: Gift,
  description: "Sorteo secreto, presupuesto y lista de deseos. Ni el que organiza ve el reparto.",
  phase: 3,
  defaultConfig: {},
};
