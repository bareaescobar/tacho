import type { Metadata } from "next";

import { WelcomeScreen } from "@/components/welcome/WelcomeScreen";

export const metadata: Metadata = { title: "Un regalo para ti" };

/**
 * El enlace del regalo (PLAN.md §11): dedicatoria y, al pulsar, el plan
 * común precargado (`welcome.giftInvitePath`).
 */
export default function GiftPage() {
  return <WelcomeScreen gift />;
}
