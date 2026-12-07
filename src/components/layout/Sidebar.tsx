"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { UserAvatar } from "@/components/profile/UserAvatar";
import { TachoFace } from "@/components/tacho/Tacho";
import { Button } from "@/components/ui/button";
import { APP_NAME, APP_TAGLINE } from "@/config/app";
import { cn } from "@/lib/utils";

import { NAV_ITEMS, NEW_PLAN_ITEM, isActive } from "./nav";

export type SidebarAccount = { name: string; avatarUrl: string | null; isGuest: boolean };

/** Barra lateral para tablet y PC (≥ 768 px). */
export function Sidebar({ account }: { account: SidebarAccount }) {
  const pathname = usePathname();
  const NewIcon = NEW_PLAN_ITEM.icon;

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground md:flex">
      <Link href="/" className="flex items-center gap-3 border-b bg-tiles px-5 py-5">
        <TachoFace size="sm" decorative />
        <div className="flex flex-col">
          <span className="text-xl font-extrabold tracking-tight">{APP_NAME}</span>
          <span className="text-xs text-muted-foreground">{APP_TAGLINE}</span>
        </div>
      </Link>

      <div className="px-4 pt-5">
        <Button asChild size="lg" className="w-full">
          <Link href={NEW_PLAN_ITEM.href}>
            <NewIcon className="size-5" aria-hidden />
            {NEW_PLAN_ITEM.label}
            <kbd className="ml-auto rounded-md bg-primary-foreground/20 px-1.5 text-xs font-medium">
              N
            </kbd>
          </Link>
        </Button>
      </div>

      <nav aria-label="Navegación principal" className="flex flex-col gap-1 px-3 py-5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-sidebar-foreground",
              )}
            >
              <Icon
                className={cn("size-5", active && "text-sidebar-primary")}
                strokeWidth={active ? 2.4 : 2}
                aria-hidden
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <Link
        href="/perfil"
        className="mt-auto flex min-h-16 items-center gap-3 border-t px-5 py-3 transition-colors hover:bg-sidebar-accent/60"
      >
        <UserAvatar name={account.name} src={account.avatarUrl} size="sm" />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold">{account.name}</span>
          <span className="text-xs text-muted-foreground">
            {account.isGuest ? "Invitado" : "Ver perfil"}
          </span>
        </div>
      </Link>
    </aside>
  );
}
