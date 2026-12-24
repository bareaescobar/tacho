import "@fontsource-variable/inter";
import "./globals.css";

import { SerwistProvider } from "@serwist/turbopack/react";
import type { Metadata, Viewport } from "next";

import { ThemeProvider } from "@/components/ThemeProvider";
import { AppToaster } from "@/components/feedback/AppToaster";
import { SwAutoUpdate } from "@/components/pwa/SwAutoUpdate";
import { VoiceProvider } from "@/components/tacho/VoiceProvider";
import { APP_DESCRIPTION, APP_NAME, BRAND_COLORS } from "@/config/app";
import { getSaleroLevel } from "@/server/voice";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: APP_DESCRIPTION,
  appleWebApp: { capable: true, title: APP_NAME, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: BRAND_COLORS.backgroundLight },
    { media: "(prefers-color-scheme: dark)", color: BRAND_COLORS.backgroundDark },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const salero = await getSaleroLevel();

  return (
    <html lang="es" suppressHydrationWarning className="h-full antialiased">
      <body className="min-h-full">
        <SerwistProvider swUrl="/serwist/sw.js" disable={process.env.NODE_ENV === "development"}>
          <ThemeProvider
            attribute="class"
            defaultTheme="system"
            enableSystem
            disableTransitionOnChange
          >
            <VoiceProvider level={salero}>
              {children}
              <AppToaster />
              {process.env.NODE_ENV === "production" ? <SwAutoUpdate /> : null}
            </VoiceProvider>
          </ThemeProvider>
        </SerwistProvider>
      </body>
    </html>
  );
}
