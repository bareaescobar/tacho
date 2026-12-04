import { BookHeart, CircleUser, House, Plus, Users, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** Secciones principales (PLAN.md §7). */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Inicio", icon: House },
  { href: "/diario", label: "Diario", icon: BookHeart },
  { href: "/personas", label: "Personas", icon: Users },
  { href: "/perfil", label: "Perfil", icon: CircleUser },
];

export const NEW_PLAN_ITEM: NavItem = { href: "/nuevo", label: "Nuevo plan", icon: Plus };

export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
