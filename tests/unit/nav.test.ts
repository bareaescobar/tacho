import { describe, expect, it } from "vitest";

import { isActive, isFocusRoute } from "@/components/layout/nav";

describe("isActive", () => {
  it("Inicio solo está activo en la raíz", () => {
    expect(isActive("/", "/")).toBe(true);
    expect(isActive("/diario", "/")).toBe(false);
    expect(isActive("/calendario", "/")).toBe(true);
  });

  it("las secciones se activan también en sus subrutas", () => {
    expect(isActive("/diario", "/diario")).toBe(true);
    expect(isActive("/diario/2026", "/diario")).toBe(true);
    expect(isActive("/diarios", "/diario")).toBe(false);
  });
});

describe("isFocusRoute", () => {
  it("los formularios ocultan la barra inferior", () => {
    expect(isFocusRoute("/nuevo")).toBe(true);
    expect(isFocusRoute("/plan/abc/editar")).toBe(true);
    expect(isFocusRoute("/plan/abc/recuerdo")).toBe(true);
    expect(isFocusRoute("/plan/abc")).toBe(false);
    expect(isFocusRoute("/")).toBe(false);
    expect(isFocusRoute("/personas")).toBe(false);
  });
});
