/** Info clave del plan (PLAN.md §6.3). Iconos como nombres de lucide. */

export const KEY_INFO_ICONS = [
  "pin",
  "hash",
  "key",
  "phone",
  "wifi",
  "car",
  "home",
  "clock",
  "user",
  "ticket",
  "link",
  "bell",
] as const;

export type KeyInfoIcon = (typeof KEY_INFO_ICONS)[number];

export type KeyInfoSuggestion = { label: string; icon: KeyInfoIcon };

export function toKeyInfoIcon(value: string | null | undefined): KeyInfoIcon {
  return (KEY_INFO_ICONS as readonly string[]).includes(value ?? "")
    ? (value as KeyInfoIcon)
    : "pin";
}

const PHONE_RE = /^\+?[\d\s().-]{6,20}$/;

/** Enlace para el valor: web si es una URL, llamada si es un teléfono; null si es texto. */
export function keyInfoHref(value: string): string | null {
  const v = value.trim();
  if (/^https?:\/\/\S+$/i.test(v)) {
    try {
      return new URL(v).toString();
    } catch {
      return null;
    }
  }
  if (PHONE_RE.test(v)) {
    const digits = v.replace(/[^\d+]/g, "");
    if (digits.replace("+", "").length >= 6) return `tel:${digits}`;
  }
  return null;
}

/** Icono probable a partir de la etiqueta (para cuando se escribe a mano). */
export function guessKeyInfoIcon(label: string): KeyInfoIcon {
  const l = label.toLocaleLowerCase("es-ES");
  if (/wifi/.test(l)) return "wifi";
  if (/tel[eé]fono|m[oó]vil|llamar/.test(l)) return "phone";
  if (/c[oó]digo|clave|llave|puerta/.test(l)) return "key";
  if (/pista|n[uú]mero|mesa|habitaci[oó]n/.test(l)) return "hash";
  if (/aparca|parking|coche/.test(l)) return "car";
  if (/alojamiento|casa|apartamento|hotel/.test(l)) return "home";
  if (/hora|check|llegada|salida/.test(l)) return "clock";
  if (/reserva|qui[eé]n|nombre/.test(l)) return "user";
  if (/entrada|ticket/.test(l)) return "ticket";
  if (/timbre|portero/.test(l)) return "bell";
  if (/web|enlace|link/.test(l)) return "link";
  return "pin";
}
