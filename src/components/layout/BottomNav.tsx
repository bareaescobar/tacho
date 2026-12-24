"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

import { NAV_ITEMS, NEW_PLAN_ITEM, isActive, isFocusRoute, type NavItem } from "./nav";

function Tab({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl text-xs font-medium transition-colors",
        active ? "text-primary" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <Icon
        className={cn("size-6", active && "motion-safe:animate-pop")}
        strokeWidth={active ? 2.4 : 2}
        aria-hidden
      />
      {item.label}
    </Link>
  );
}

/** Barra inferior para móvil (< 768 px): 4 pestañas y el botón central +. */
export function BottomNav() {
  const pathname = usePathname();
  const [first, second, third, fourth] = NAV_ITEMS;
  const NewIcon = NEW_PLAN_ITEM.icon;
  if (isFocusRoute(pathname)) return null;

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-card/95 pb-safe backdrop-blur supports-[backdrop-filter]:bg-card/85 md:hidden"
    >
      <div className="mx-auto flex max-w-lg items-center gap-1 px-2 pt-1">
        <Tab item={first} active={isActive(pathname, first.href)} />
        <Tab item={second} active={isActive(pathname, second.href)} />
        <div className="flex flex-1 justify-center">
          <Link
            href={NEW_PLAN_ITEM.href}
            aria-label={NEW_PLAN_ITEM.label}
            aria-current={isActive(pathname, NEW_PLAN_ITEM.href) ? "page" : undefined}
            className="-mt-6 flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg ring-4 ring-background transition-transform active:scale-95 motion-safe:hover:rotate-90"
          >
            <NewIcon className="size-7" strokeWidth={2.5} aria-hidden />
          </Link>
        </div>
        <Tab item={third} active={isActive(pathname, third.href)} />
        <Tab item={fourth} active={isActive(pathname, fourth.href)} />
      </div>
    </nav>
  );
}
