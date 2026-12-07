import type { ReactNode } from "react";

import { BottomNav } from "./BottomNav";
import { KeyboardShortcuts } from "./KeyboardShortcuts";
import { Sidebar, type SidebarAccount } from "./Sidebar";

/**
 * Estructura de la app: barra inferior en móvil y barra lateral en PC.
 * El contenido va centrado con un ancho cómodo de leer.
 */
export function AppShell({ children, account }: { children: ReactNode; account: SidebarAccount }) {
  return (
    <div className="flex min-h-dvh">
      <Sidebar account={account} />
      <div className="flex min-w-0 flex-1 flex-col">
        <main
          id="contenido"
          className="mx-auto w-full max-w-5xl flex-1 px-4 pt-safe pb-28 md:px-8 md:pb-10"
        >
          {children}
        </main>
      </div>
      <BottomNav />
      <KeyboardShortcuts />
    </div>
  );
}
