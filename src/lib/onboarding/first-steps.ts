/** Primeros pasos en Inicio (lógica pura, sin React ni Supabase). */
export type FirstStepKey = "plan" | "invite" | "push";

export type FirstStep = { key: FirstStepKey; label: string; href: string; done: boolean };

export type FirstStepsInput = {
  /** Plan más reciente que he organizado, si hay. */
  myPlanId: string | null;
  /** Alguien más (con o sin cuenta) está en alguno de mis planes. */
  invited: boolean;
  /** Avisos activados en este dispositivo. */
  pushOn: boolean;
};

export function firstSteps({ myPlanId, invited, pushOn }: FirstStepsInput): FirstStep[] {
  return [
    { key: "plan", label: "Crea tu primer plan", href: "/nuevo", done: !!myPlanId },
    {
      key: "invite",
      label: "Invita a tu gente por WhatsApp",
      href: myPlanId ? `/plan/${myPlanId}#quien` : "/nuevo",
      done: invited,
    },
    { key: "push", label: "Activa los avisos", href: "/perfil#avisos", done: pushOn },
  ];
}

export function firstStepsDone(steps: FirstStep[]): number {
  return steps.filter((s) => s.done).length;
}
