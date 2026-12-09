import type { ReactNode } from "react";

import { AppMain } from "./AppMain";
import { BottomNav } from "./BottomNav";
import { FlashToast } from "@/components/feedback/FlashToast";
import { WaTestGuard, type WaTestSettings } from "@/components/feedback/WaTestGuard";
import { Suspense } from "react";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { Sidebar, type SidebarAccount } from "./Sidebar";

/**
 * Estructura de la app: barra inferior en móvil y barra lateral en PC.
 * El contenido va centrado con un ancho cómodo de leer.
 */
export function AppShell({
  children,
  account,
  waTest,
}: {
  children: ReactNode;
  account: SidebarAccount;
  waTest: WaTestSettings;
}) {
  return (
    <WaTestGuard settings={waTest}>
      <div className="flex min-h-dvh">
        <Sidebar account={account} />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppMain>{children}</AppMain>
        </div>
        <BottomNav />
        <KeyboardShortcuts />
        <Suspense fallback={null}>
          <FlashToast />
        </Suspense>
      </div>
    </WaTestGuard>
  );
}
