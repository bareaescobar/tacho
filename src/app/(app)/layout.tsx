import { AppShell } from "@/components/layout/AppShell";
import { requireOnboardedProfile } from "@/server/auth";
import { getWaTest } from "@/server/contacts";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { user, profile } = await requireOnboardedProfile();
  const waTest = await getWaTest();
  return (
    <AppShell
      account={{
        name: profile.display_name,
        avatarUrl: profile.avatar_url,
        isGuest: user.isAnonymous,
      }}
      waTest={waTest}
    >
      {children}
    </AppShell>
  );
}
