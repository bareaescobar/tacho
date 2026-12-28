import { Hourglass } from "lucide-react";

import type { ModuleManifest } from "../types";

export const timeCapsuleManifest: ModuleManifest = {
  key: "time_capsule",
  name: "Cápsula del tiempo",
  icon: Hourglass,
  description: "Mensajes que nadie lee hasta el día que elijáis.",
  phase: 3,
  defaultConfig: {},
};
