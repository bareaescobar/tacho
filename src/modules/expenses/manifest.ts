import { Wallet } from "lucide-react";

import type { ModuleManifest } from "../types";

export const expensesManifest: ModuleManifest = {
  key: "expenses",
  name: "Gastos",
  icon: Wallet,
  description: "Quién ha pagado qué y quién debe a quién, sin calculadora.",
  phase: 2,
  defaultConfig: {},
};
