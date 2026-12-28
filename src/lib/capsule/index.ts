/** Cápsula del tiempo (H22). */
import { addMonths, addYears } from "date-fns";

export type CapsuleState = "unset" | "sealed" | "open";

export function capsuleState(openAt: string | null, now: Date = new Date()): CapsuleState {
  if (!openAt) return "unset";
  return new Date(openAt).getTime() <= now.getTime() ? "open" : "sealed";
}

/** Atajos de apertura: dentro de 6 meses, 1 año o 5 años (fecha YYYY-MM-DD). */
export function capsulePresets(now: Date = new Date()): { label: string; date: string }[] {
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  return [
    { label: "En 6 meses", date: ymd(addMonths(now, 6)) },
    { label: "En 1 año", date: ymd(addYears(now, 1)) },
    { label: "En 5 años", date: ymd(addYears(now, 5)) },
  ];
}
