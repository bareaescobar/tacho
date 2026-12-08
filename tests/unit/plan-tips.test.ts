import { describe, expect, it } from "vitest";

import { planTipKey } from "@/lib/plans/tips";

const now = new Date("2026-12-10T10:00:00Z");

describe("consejo de Tacho en el plan", () => {
  it("sin fecha pide votarla", () => {
    expect(planTipKey({ status: "proposed", startsAt: null, hasPlace: true }, now)).toBe(
      "tipPlanUndecided",
    );
  });
  it("hoy gana a todo", () => {
    expect(
      planTipKey({ status: "confirmed", startsAt: "2026-12-10T21:00:00Z", hasPlace: false }, now),
    ).toBe("tipPlanToday");
  });
  it("falta sitio, o queda poco", () => {
    expect(
      planTipKey({ status: "confirmed", startsAt: "2026-12-20T21:00:00Z", hasPlace: false }, now),
    ).toBe("tipPlanNoPlace");
    expect(
      planTipKey({ status: "confirmed", startsAt: "2026-12-12T21:00:00Z", hasPlace: true }, now),
    ).toBe("tipPlanSoon");
    expect(
      planTipKey({ status: "confirmed", startsAt: "2026-12-30T21:00:00Z", hasPlace: true }, now),
    ).toBeNull();
  });
  it("cancelados, terminados y pasados no llevan consejo", () => {
    expect(planTipKey({ status: "cancelled", startsAt: null, hasPlace: false }, now)).toBeNull();
    expect(planTipKey({ status: "done", startsAt: null, hasPlace: false }, now)).toBeNull();
    expect(
      planTipKey({ status: "confirmed", startsAt: "2026-12-01T21:00:00Z", hasPlace: true }, now),
    ).toBeNull();
  });
});
