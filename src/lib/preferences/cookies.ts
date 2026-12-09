/** Cookies de preferencias del dispositivo (no son datos de cuenta). */
export const WELCOMED_COOKIE = "tacho_welcomed";
export const SALERO_COOKIE = "tacho_salero";

/** Un año, en segundos. */
export const PREFERENCE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/** Último modo usado para crear planes: "wizard" (con Tacho) o "quick". */
export const CREATE_MODE_COOKIE = "tacho_create_mode";
export type CreateMode = "wizard" | "quick";
export function toCreateMode(value: string | undefined): CreateMode {
  return value === "quick" ? "quick" : "wizard";
}

/** Vista de Planes (Lista o Calendario): se queda hasta que la cambies. */
export const PLANS_VIEW_COOKIE = "tacho_plans_view";
