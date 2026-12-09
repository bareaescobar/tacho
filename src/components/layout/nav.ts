import { BookHeart, CalendarCheck, CircleUser, Plus, Users, type LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

/** Secciones principales (PLAN.md §7). */
export const NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Planes", icon: CalendarCheck },
  { href: "/diario", label: "Diario", icon: BookHeart },
  { href: "/personas", label: "Personas", icon: Users },
  { href: "/perfil", label: "Perfil", icon: CircleUser },
];

export const NEW_PLAN_ITEM: NavItem = { href: "/nuevo", label: "Nuevo plan", icon: Plus };

export function isActive(pathname: string, href: string): boolean {
  // El calendario es otra vista de Planes.
  if (href === "/") return pathname === "/" || pathname.startsWith("/calendario");
  return pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * Pantallas de tarea (formularios): en móvil se oculta la barra inferior y
 * el botón de guardar queda fijo abajo. Se sale con el botón de atrás.
 */
const FOCUS_ROUTES = [
  /^\/nuevo\/?$/,
  /^\/plan\/[^/]+\/(editar|lugar|personas|modulos|votacion|recuerdo)\/?$/,
  /^\/personas\/contacto\/nuevo\/?$/,
];

export function isFocusRoute(pathname: string): boolean {
  return FOCUS_ROUTES.some((r) => r.test(pathname));
}
