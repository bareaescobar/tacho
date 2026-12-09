/**
 * Modo pruebas de WhatsApp: mientras se prueba la app, los enlaces wa.me solo
 * se abren para los números permitidos. Lógica pura.
 */

export type WaTarget = {
  /** Número sin "+" (wa.me/<tel>) o null si es «elegir chat». */
  phone: string | null;
  text: string;
};

/** Lee un enlace de WhatsApp (wa.me o api.whatsapp.com). null si no lo es. */
export function parseWhatsAppLink(href: string): WaTarget | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  let phone: string | null = null;
  if (url.hostname === "wa.me") {
    phone = url.pathname.replace(/^\/+|\/+$/g, "") || null;
  } else if (url.hostname === "api.whatsapp.com" || url.protocol === "whatsapp:") {
    phone = url.searchParams.get("phone") || null;
  } else {
    return null;
  }
  if (phone && !/^\d{7,15}$/.test(phone)) phone = null;
  return { phone, text: url.searchParams.get("text") ?? "" };
}

const digits = (phone: string) => phone.replace(/\D/g, "");

/** ¿Se puede abrir este enlace en modo pruebas? Solo a números permitidos. */
export function isAllowedInTestMode(target: WaTarget, allowed: readonly string[]): boolean {
  if (!target.phone) return false;
  return allowed.some((p) => digits(p) === target.phone);
}
