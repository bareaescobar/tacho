import { ShoppingBasket } from "lucide-react";

import type { ModuleManifest } from "../types";

export const bringListManifest: ModuleManifest = {
  key: "bring_list",
  name: "Quién trae qué",
  icon: ShoppingBasket,
  description: "La lista de lo que hay que llevar, y quién se encarga de cada cosa.",
  phase: 1,
  defaultConfig: {},
};
