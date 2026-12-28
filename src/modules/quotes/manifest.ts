import { Quote } from "lucide-react";

import type { ModuleManifest } from "../types";

export const quotesManifest: ModuleManifest = {
  key: "quotes",
  name: "Frases del plan",
  icon: Quote,
  description: "Lo que se dijo y no se puede olvidar.",
  phase: 3,
  defaultConfig: {},
};
