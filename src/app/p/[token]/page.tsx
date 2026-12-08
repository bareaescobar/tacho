import type { Metadata } from "next";

import { InviteScreen, inviteMetadata } from "@/components/invite/InviteScreen";

export async function generateMetadata({ params }: PageProps<"/p/[token]">): Promise<Metadata> {
  return inviteMetadata((await params).token);
}

/** Enlace general del plan (PLAN.md §6.5). */
export default async function InvitePage({ params }: PageProps<"/p/[token]">) {
  const { token } = await params;
  return <InviteScreen token={token} path={`/p/${token}`} />;
}
