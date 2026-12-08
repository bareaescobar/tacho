import type { Metadata } from "next";

import { InviteScreen, inviteMetadata } from "@/components/invite/InviteScreen";

export async function generateMetadata({ params }: PageProps<"/i/[token]">): Promise<Metadata> {
  return inviteMetadata((await params).token);
}

/** Enlace personal de invitación (PLAN.md §6.5). */
export default async function InvitePage({ params }: PageProps<"/i/[token]">) {
  const { token } = await params;
  return <InviteScreen token={token} path={`/i/${token}`} />;
}
