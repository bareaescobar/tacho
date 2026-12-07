import { AppShell } from "@/components/layout/AppShell";
import { requireOnboardedProfile } from "@/server/auth";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const { user, profile } = await requireOnboardedProfile();
  return (
    <AppShell
      account={{
        name: profile.display_name,
        avatarUrl: profile.avatar_url,
        isGuest: user.isAnonymous,
      }}
    >
      {children}
    </AppShell>
  );
}
