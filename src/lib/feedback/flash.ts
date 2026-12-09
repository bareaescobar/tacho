/**
 * Avisos tras guardar ("flash"): las server actions redirigen con `?hecho=<clave>`
 * y la app enseña un aviso de Tacho y limpia el parámetro. Lógica pura.
 */

export const FLASH_PARAM = "hecho";

export const FLASH_KEYS = {
  guardado: "savedToast",
  lugar: "placeSavedToast",
  personas: "peopleAddedToast",
  recuerdo: "memoryUpdatedToast",
  perfil: "profileSaved",
  amigo: "contactSavedToast",
  fusionado: "contactsMergedToast",
  quitado: "removedToast",
} as const;

export type FlashKey = keyof typeof FLASH_KEYS;
export type FlashVoiceKey = (typeof FLASH_KEYS)[FlashKey];

export function isFlashKey(value: unknown): value is FlashKey {
  return typeof value === "string" && Object.hasOwn(FLASH_KEYS, value);
}

/** Añade `?hecho=<clave>` a una ruta, respetando su query y su #ancla. */
export function withFlash(path: string, key: FlashKey): string {
  const hashAt = path.indexOf("#");
  const base = hashAt >= 0 ? path.slice(0, hashAt) : path;
  const hash = hashAt >= 0 ? path.slice(hashAt) : "";
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}${FLASH_PARAM}=${key}${hash}`;
}

/** Quita el parámetro del aviso de una query (para no repetirlo al recargar). */
export function withoutFlash(search: string): string {
  const params = new URLSearchParams(search);
  params.delete(FLASH_PARAM);
  const rest = params.toString();
  return rest ? `?${rest}` : "";
}
