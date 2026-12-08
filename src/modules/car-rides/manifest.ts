import { Car } from "lucide-react";

import type { ModuleManifest } from "../types";

export const carRidesManifest: ModuleManifest = {
  key: "car_rides",
  name: "Coches",
  icon: Car,
  description: "Quién lleva coche, cuántas plazas quedan y quién va con quién.",
  phase: 2,
  defaultConfig: {},
};
