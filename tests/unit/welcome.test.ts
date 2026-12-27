import { describe, expect, it } from "vitest";

import { safeGiftPath } from "@/config/welcome";

describe("safeGiftPath", () => {
  it("acepta enlaces de invitación propios", () => {
    expect(safeGiftPath("/p/abc_123-x")).toBe("/p/abc_123-x");
    expect(safeGiftPath("https://tacho-nine.vercel.app/i/tok")).toBe("/i/tok");
  });
  it("nunca redirige fuera ni a otras rutas", () => {
    expect(safeGiftPath(null)).toBe("/");
    expect(safeGiftPath("//evil.com/p/x")).toBe("/");
    expect(safeGiftPath("/perfil")).toBe("/");
    expect(safeGiftPath("/p/x?y=1")).toBe("/");
  });
});
