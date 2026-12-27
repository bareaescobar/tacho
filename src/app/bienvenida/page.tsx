import type { Metadata } from "next";

import { WelcomeScreen } from "@/components/welcome/WelcomeScreen";

export const metadata: Metadata = { title: "Bienvenida" };

/** Primer arranque: Tacho se presenta (PLAN.md §1b y §11). */
export default function WelcomePage() {
  return <WelcomeScreen />;
}
