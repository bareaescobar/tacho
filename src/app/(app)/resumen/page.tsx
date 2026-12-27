import { redirect } from "next/navigation";

import { defaultRecapYear } from "@/lib/recap";

/** /resumen → el año que toca (en enero, el que acaba de terminar). */
export default function RecapIndex() {
  redirect(`/resumen/${defaultRecapYear(new Date())}`);
}
