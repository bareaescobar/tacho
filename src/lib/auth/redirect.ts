/**
 * Rutas de vuelta tras el login (`?next=`). Solo se aceptan rutas internas,
 * para que nadie pueda usar el login para redirigir a otra web.
 */
export const DEFAULT_AFTER_LOGIN = "/";

export function safeNextPath(next: string | null | undefined): string {
  if (!next) return DEFAULT_AFTER_LOGIN;
  const value = next.trim();
  // Debe empezar por una sola barra: nada de "//evil.com" ni "/\evil.com".
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return DEFAULT_AFTER_LOGIN;
  }
  // Sin caracteres de control (p. ej. saltos de línea en cabeceras).
  if (/[\u0000-\u001f\u007f]/.test(value)) return DEFAULT_AFTER_LOGIN;
  // No volver a pantallas de auth en bucle.
  if (/^\/(entrar|auth)(\/|$|\?)/.test(value)) return DEFAULT_AFTER_LOGIN;
  return value;
}

/** URL de login con la ruta de vuelta. */
export function loginPath(next?: string | null): string {
  const safe = safeNextPath(next);
  return safe === DEFAULT_AFTER_LOGIN ? "/entrar" : `/entrar?next=${encodeURIComponent(safe)}`;
}
