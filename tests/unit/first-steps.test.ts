import { describe, expect, it } from "vitest";

import { firstSteps, firstStepsDone } from "@/lib/onboarding/first-steps";

describe("primeros pasos", () => {
  it("sin nada hecho, invitar lleva a crear plan", () => {
    const s = firstSteps({ myPlanId: null, invited: false, pushOn: false });
    expect(firstStepsDone(s)).toBe(0);
    expect(s[1].href).toBe("/nuevo");
  });
  it("con plan, invitar lleva al bloque Quién de ese plan", () => {
    const s = firstSteps({ myPlanId: "abc", invited: true, pushOn: false });
    expect(s[1].href).toBe("/plan/abc#quien");
    expect(firstStepsDone(s)).toBe(2);
  });
  it("todo hecho", () => {
    expect(firstStepsDone(firstSteps({ myPlanId: "a", invited: true, pushOn: true }))).toBe(3);
  });
});
