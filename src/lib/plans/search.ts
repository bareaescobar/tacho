import { nameKey } from "@/lib/plans/names";

/** Buscar planes por título, sitio o descripción, sin tildes ni mayúsculas. */
export type SearchablePlan = {
  id: string;
  title: string;
  place: string | null;
  description: string | null;
  starts_at: string | null;
};

export function searchPlans<T extends SearchablePlan>(plans: T[], query: string, limit = 50): T[] {
  const words = nameKey(query).split(" ").filter(Boolean);
  if (!words.length) return [];
  const scored = plans.flatMap((p) => {
    const title = nameKey(p.title);
    const rest = nameKey(`${p.place ?? ""} ${p.description ?? ""}`);
    if (!words.every((w) => title.includes(w) || rest.includes(w))) return [];
    // Primero lo que coincide en el título.
    const score = words.filter((w) => title.includes(w)).length;
    return [{ p, score }];
  });
  return scored
    .sort((a, b) => b.score - a.score || (b.p.starts_at ?? "").localeCompare(a.p.starts_at ?? ""))
    .slice(0, limit)
    .map((s) => s.p);
}
