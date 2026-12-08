/**
 * Fotos del plan (PLAN.md §6.12). Lógica pura: tamaños y rutas.
 * La compresión se hace en el cliente con canvas; aquí solo las cuentas.
 */

export const PHOTO_MAX_SIDE = 1600;
export const PHOTO_MAX_PER_UPLOAD = 10;
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;
export const PHOTO_BUCKET = "plan-photos";

/** Tamaño final dentro de un cuadrado de `max` px, sin agrandar. */
export function fitWithin(
  width: number,
  height: number,
  max: number = PHOTO_MAX_SIDE,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) return { width: 0, height: 0 };
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** Ruta en el bucket: <plan>/<usuario>/<id>.<ext>. La RLS de Storage depende de ella. */
export function photoPath(planId: string, userId: string, id: string, type: string): string {
  const ext = type === "image/webp" ? "webp" : "jpg";
  return `${planId}/${userId}/${id}.${ext}`;
}

/** ¿La ruta es de este plan y de esta persona? */
export function isOwnPhotoPath(path: string, planId: string, userId: string): boolean {
  return new RegExp(`^${planId}/${userId}/[A-Za-z0-9-]+\\.(webp|jpg)$`).test(path);
}
