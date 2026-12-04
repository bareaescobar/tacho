/** Poses de la mascota (PLAN.md §1b). Cada una es `public/tacho/<pose>.svg`. */
export const TACHO_POSES = [
  "saluda",
  "contento",
  "celebra",
  "piensa",
  "triste",
  "duerme",
  "foto",
  "ruleta",
] as const;

export type TachoPose = (typeof TACHO_POSES)[number];

/** Texto alternativo (funcional, neutro) de cada pose. */
export const TACHO_POSE_ALT: Record<TachoPose, string> = {
  saluda: "Tacho saludando",
  contento: "Tacho contento",
  celebra: "Tacho celebrando con confeti",
  piensa: "Tacho pensando",
  triste: "Tacho triste",
  duerme: "Tacho durmiendo",
  foto: "Tacho haciendo una foto con el móvil",
  ruleta: "Tacho girando la ruleta",
};

export const TACHO_SIZES = { xs: 32, sm: 56, md: 96, lg: 160, xl: 220 } as const;
export type TachoSize = keyof typeof TACHO_SIZES;
