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
};

export const welcome: WelcomeConfig = {
  showDedication: true,
  from: "Edu",
  to: "Tacho",
  message:
    "Para que no se nos escape ni un plan más. Que vengan muchas cañas, muchas risas y muchos días como el mejor de tu vida.",
};
