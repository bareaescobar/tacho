import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ProfileForm } from "@/components/profile/ProfileForm";
import { Tacho } from "@/components/tacho/Tacho";
import { safeNextPath } from "@/lib/auth/redirect";
import { needsOnboarding } from "@/lib/profile/schema";
import { requireUser } from "@/server/auth";
import { sayLine } from "@/server/voice";

export const metadata: Metadata = { title: "Tu perfil" };

export default async function OnboardingPage({ searchParams }: PageProps<"/onboarding">) {
  const params = await searchParams;
  const next = safeNextPath(typeof params.next === "string" ? params.next : null);
  const { profile } = await requireUser();
  if (profile && !needsOnboarding(profile)) redirect(next);

  const hello = await sayLine("onboardingHello");

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-tiles px-6 pt-safe pb-safe">
      <div className="flex w-full max-w-md flex-col gap-6 py-10">
        <div className="flex flex-col items-center gap-3 text-center">
          <Tacho pose="contento" size="lg" priority />
          <h1 className="text-2xl font-extrabold tracking-tight text-balance text-primary">
            {hello}
          </h1>
        </div>
        <div className="rounded-3xl border bg-card/95 p-5 text-card-foreground shadow-sm backdrop-blur">
          <ProfileForm
            mode="onboarding"
            next={next}
            defaults={{
              displayName: profile?.display_name ?? "",
              phone: profile?.phone ?? null,
              avatarUrl: profile?.avatar_url ?? null,
            }}
          />
        </div>
      </div>
    </main>
  );
}
