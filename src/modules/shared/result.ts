import "server-only";

export type ModuleResult = { ok: true } | { ok: false; message: string };

const COMMON: Record<string, string> = {
  not_member: "Tienes que estar en el plan para esto.",
  not_allowed: "Esto solo lo puede tocar quien lo puso o quien organiza.",
  not_organizer: "Esto solo lo puede hacer quien organiza.",
  module_not_installed: "Este plan no tiene esta herramienta.",
  plan_closed: "Este plan está cancelado.",
};

/** Error amable para el usuario y detallado en los logs. */
export function moduleFail(
  where: string,
  error: { message?: string } | null,
  extra: Record<string, string> = {},
): ModuleResult {
  console.error(`[${where}]`, error);
  const all = { ...COMMON, ...extra };
  const key = Object.keys(all).find((k) => error?.message?.includes(k));
  return { ok: false, message: key ? all[key] : "Ojú, algo ha fallado. ¿Lo intentamos otra vez?" };
}
