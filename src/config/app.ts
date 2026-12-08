/**
 * Configuración central de la app. El nombre se cambia solo aquí.
 * Los colores de marca reales viven como tokens en `src/app/globals.css`;
 * aquí solo están los que el navegador necesita fuera del CSS
 * (manifest, barra del navegador), que no pueden leer variables CSS.
 */
export const APP_NAME = "Tacho";
export const APP_SHORT_NAME = "Tacho";
export const APP_DESCRIPTION =
  "La ficha única de cada plan con tus amigos: cuándo, dónde, quién va y qué hay que llevar.";
export const APP_TAGLINE = "Tus planes, sin caos";

export const APP_LOCALE = "es-ES";
export const APP_TIME_ZONE = "Europe/Madrid";

/** Colores para el manifest y `theme-color` (deben coincidir con los tokens del tema). */
export const BRAND_COLORS = {
  /** Crema / albero claro: `--background` en modo claro. */
  backgroundLight: "#fbf6ec",
  /** Fondo cálido oscuro: `--background` en modo oscuro. */
  backgroundDark: "#1f1a16",
  /** Naranja atardecer sobre el Guadalquivir: `--primary`. */
  primary: "#c2552a",
} as const;

export const APP_CREDITS = { madeBy: "Edu" } as const;

/**
 * Centro para priorizar resultados al buscar sitios (Sevilla). Solo ordena
 * por cercanía: se encuentran sitios de cualquier lugar.
 */
export const MAP_SEARCH_BIAS = { lat: 37.389, lng: -5.984 } as const;
