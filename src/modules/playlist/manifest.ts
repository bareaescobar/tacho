import { Music } from "lucide-react";

import type { ModuleManifest } from "../types";

export const playlistManifest: ModuleManifest = {
  key: "playlist",
  name: "Playlist",
  icon: Music,
  description: "Cada uno pone sus canciones para el plan.",
  phase: 3,
  defaultConfig: {},
};
