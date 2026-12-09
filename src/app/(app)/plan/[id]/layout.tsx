import type { ReactNode } from "react";

/** Ficha del plan con una hoja opcional encima (editar sin salir del plan). */
export default function PlanLayout({ children, sheet }: { children: ReactNode; sheet: ReactNode }) {
  return (
    <>
      {children}
      {sheet}
    </>
  );
}
