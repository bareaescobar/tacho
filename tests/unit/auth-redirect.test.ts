import { describe, expect, it } from "vitest";

import { loginPath, safeNextPath } from "@/lib/auth/redirect";

describe("safeNextPath", () => {
  it("acepta rutas internas", () => {
    expect(safeNextPath("/diario")).toBe("/diario");
    expect(safeNextPath("/plan/123?tab=gastos")).toBe("/plan/123?tab=gastos");
  });

  it("rechaza redirecciones a otras webs", () => {
    for (const bad of [
      "https://evil.com",
      "//evil.com",
      "/\\evil.com",
      "evil.com",
      "javascript:alert(1)",
    ]) {
      expect(safeNextPath(bad), bad).toBe("/");
    }
  });

  it("rechaza caracteres de control y bucles de login", () => {
    expect(safeNextPath("/diario\r\nSet-Cookie: x")).toBe("/");
    expect(safeNextPath("/entrar")).toBe("/");
    expect(safeNextPath("/auth/callback")).toBe("/");
  });

  it("por defecto vuelve a Inicio", () => {
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath(undefined)).toBe("/");
    expect(safeNextPath("")).toBe("/");
  });
});

describe("loginPath", () => {
  it("añade la ruta de vuelta solo si no es Inicio", () => {
    expect(loginPath()).toBe("/entrar");
    expect(loginPath("/")).toBe("/entrar");
    expect(loginPath("/diario")).toBe("/entrar?next=%2Fdiario");
    expect(loginPath("//evil.com")).toBe("/entrar");
  });
});
