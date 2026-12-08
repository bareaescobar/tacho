import { inviteOgImage, OG_SIZE } from "@/components/invite/og-image";

export const alt = "Invitación a un plan";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  return inviteOgImage((await params).token);
}
