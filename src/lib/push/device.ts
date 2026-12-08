/** Qué puede hacer este dispositivo con los avisos (sin tocar el DOM: se le pasan los datos). */
export type PushSupport = "supported" | "ios-needs-install" | "unsupported";

export function isIos(userAgent: string, maxTouchPoints = 0): boolean {
  return (
    /iPad|iPhone|iPod/.test(userAgent) ||
    // iPad con iPadOS se presenta como Mac.
    (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  );
}

export function pushSupport(input: {
  userAgent: string;
  maxTouchPoints?: number;
  standalone: boolean;
  hasPushManager: boolean;
  hasNotification: boolean;
}): PushSupport {
  const ios = isIos(input.userAgent, input.maxTouchPoints);
  // En iPhone/iPad solo funciona con la app añadida a la pantalla de inicio (iOS 16.4+).
  if (ios && !input.standalone) return "ios-needs-install";
  if (input.hasPushManager && input.hasNotification) return "supported";
  return "unsupported";
}

/** Clave VAPID (base64url) al formato que pide `pushManager.subscribe`. */
export function base64UrlToBytes(base64Url: string): Uint8Array<ArrayBuffer> {
  const padded = (base64Url + "=".repeat((4 - (base64Url.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const raw = atob(padded);
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}
