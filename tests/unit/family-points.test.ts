import { describe, expect, it } from "vitest";

import { fpBalance, fpCost, fpHint, parseFp } from "@/lib/family-points";

describe("family points", () => {
  it("saldo", () => {
    expect(fpBalance([{ delta: 2 }, { delta: 1 }, { delta: -3 }, { delta: 5 }])).toBe(5);
    expect(fpBalance([])).toBe(0);
  });
  it("coste por tipo de plan", () => {
    expect(fpCost("trip")).toBe(5);
    expect(fpCost("quick")).toBe(1);
    expect(fpCost(null)).toBe(2);
    expect(fpCost("raro")).toBe(2);
  });
  it("pista para el plan", () => {
    expect(fpHint(3, 5)).toBe("Este plan: ~3 FP · tienes 5 🙂");
    expect(fpHint(3, 1)).toBe("Este plan: ~3 FP · tienes 1 😬");
    expect(fpHint(3, 0)).toBe("Este plan: ~3 FP · tienes 0 🙈");
  });
  it("valida apuntes", () => {
    expect(parseFp({ amount: "2", reason: " Cocino ", kind: "earn" })).toEqual({
      ok: true,
      delta: 2,
      reason: "Cocino",
    });
    expect(parseFp({ amount: "3", reason: "Cena", kind: "spend" })).toMatchObject({ delta: -3 });
    expect(parseFp({ amount: "0", reason: "x", kind: "earn" }).ok).toBe(false);
    expect(parseFp({ amount: "1.5", reason: "x", kind: "earn" }).ok).toBe(false);
    expect(parseFp({ amount: "2", reason: "  ", kind: "earn" }).ok).toBe(false);
  });
});
