import { describe, expect, it } from "vitest";

import { isActive } from "@/components/layout/nav";

describe("isActive", () => {
  it("Inicio solo está activo en la raíz", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/diario", "/")).toBe(false);
  });

  it("las secciones se activan también en sus subrutas", () => {
    expect(isActive("/diario", "/diario")).toBe(true);
    expect(isActive("/diario/2026", "/diario")).toBe(true);
    expect(isActive("/diarios", "/diario")).toBe(false);
  });
});
