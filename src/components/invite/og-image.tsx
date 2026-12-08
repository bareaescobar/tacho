import { ImageResponse } from "next/og";

import { APP_NAME, BRAND_COLORS } from "@/config/app";
import { formatPlanDate } from "@/lib/dates";
import { getInvite } from "@/server/invites";

export const OG_SIZE = { width: 1200, height: 630 };

/**
 * Imagen de vista previa del enlace (WhatsApp, Telegram…). Sin emoji: el
 * renderizador no los trae y quedarían como cuadros.
 * Los colores salen de BRAND_COLORS porque aquí no hay variables CSS.
 */
export async function inviteOgImage(token: string) {
  const invite = await getInvite(token);
  const title = invite?.plan.title ?? "Un plan con tus amigos";
  const when = invite ? formatPlanDate(invite.plan.starts_at, { allDay: invite.plan.all_day }) : "";
  const where = invite?.place?.name ?? "";

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: BRAND_COLORS.backgroundLight,
        color: BRAND_COLORS.backgroundDark,
        borderTop: `24px solid ${BRAND_COLORS.primary}`,
      }}
    >
      <div style={{ display: "flex", fontSize: 40, fontWeight: 700, color: BRAND_COLORS.primary }}>
        {invite?.organizer ? `${invite.organizer} te invita` : "Te invitan a un plan"}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ display: "flex", fontSize: 84, fontWeight: 800, lineHeight: 1.05 }}>
          {title.length > 60 ? `${title.slice(0, 59)}…` : title}
        </div>
        {when ? <div style={{ display: "flex", fontSize: 44 }}>{when}</div> : null}
        {where ? <div style={{ display: "flex", fontSize: 40, opacity: 0.75 }}>{where}</div> : null}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          fontSize: 36,
        }}
      >
        <span style={{ fontWeight: 800, color: BRAND_COLORS.primary }}>{APP_NAME}</span>
        <span
          style={{
            display: "flex",
            padding: "14px 32px",
            borderRadius: 999,
            background: BRAND_COLORS.primary,
            color: BRAND_COLORS.backgroundLight,
            fontWeight: 700,
          }}
        >
          ¿Te apuntas?
        </span>
      </div>
    </div>,
    OG_SIZE,
  );
}
