/**
 * Pantalla de bienvenida personalizable (PLAN.md §11, el toque de regalo).
 * Cambia el mensaje para dedicar la app a quien la recibe.
 */
export type WelcomeConfig = {
  /** Si es `false`, la bienvenida solo muestra la presentación de Tacho. */
  showDedication: boolean;
  from: string;
  to: string;
  message: string;
  /**
   * Enlace del plan regalo (el de «Copiar enlace» de la invitación, p. ej.
   * "/p/abc123"). El enlace https://…/regalo enseña la dedicatoria y luego
   * lleva a ese plan. `null` = /regalo acaba en Inicio.
   */
  giftInvitePath: string | null;
};

export const welcome: WelcomeConfig = {
  showDedication: true,
  from: "Edu",
  to: "Tacho",
  message:
    "Para que no se nos escape ni un plan más. Que vengan muchas cañas, muchas risas y muchos días como el mejor de tu vida.",
  giftInvitePath: "/p/y8mhdlRBNDEH8mcM",
};

/** Solo rutas de invitación propias: nunca una redirección a otra web. */
export function safeGiftPath(path: string | null): string {
  if (!path) return "/";
  const local = path.replace(/^https?:\/\/[^/]+/, "");
  return /^\/(p|i)\/[A-Za-z0-9_-]+$/.test(local) ? local : "/";
}
