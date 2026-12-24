import { describe, expect, it } from "vitest";

import {
  becomesPlan,
  cravingExpiresAt,
  cravingPlanTitle,
  cravingSchema,
  cravingText,
  cravingTimeOptions,
  isCravingActive,
  resolveCravingTime,
} from "@/lib/cravings";

// 8 dic 2026, 12:10 en Madrid (UTC+1).
const now = new Date("2026-12-08T11:10:00Z");

describe("me apetece", () => {
  it("horas: ya y las siguientes en punto", () => {
    expect(cravingTimeOptions(now)).toEqual(["12:45", "13:00", "14:00", "15:00", "16:00"]);
    expect(cravingTimeOptions(new Date("2026-12-08T22:50:00Z"))).toEqual([]);
  });

  it("resuelve la hora en Madrid, hoy o mañana", () => {
    expect(resolveCravingTime("14:00", now)?.toISOString()).toBe("2026-12-08T13:00:00.000Z");
    // Las 12:00 ya pasaron hace poco: sigue siendo hoy.
    expect(resolveCravingTime("12:00", now)?.toISOString()).toBe("2026-12-08T11:00:00.000Z");
    // Las 08:00: mañana, pero son más de 12 h → no vale.
    expect(resolveCravingTime("08:00", now)).toBeNull();
    // A las 23:00, la 01:00 es mañana.
    expect(resolveCravingTime("01:00", new Date("2026-12-08T22:00:00Z"))?.toISOString()).toBe(
      "2026-12-09T00:00:00.000Z",
    );
    expect(resolveCravingTime("25:00", now)).toBeNull();
  });

  it("caduca una hora después", () => {
    const at = new Date("2026-12-08T13:00:00Z");
    expect(cravingExpiresAt(at).toISOString()).toBe("2026-12-08T14:00:00.000Z");
    expect(isCravingActive({ expiresAt: "2026-12-08T14:00:00Z" }, now)).toBe(true);
    expect(isCravingActive({ expiresAt: "2026-12-08T11:00:00Z" }, now)).toBe(false);
    expect(isCravingActive({ expiresAt: "2026-12-08T14:00:00Z", cancelled: true }, now)).toBe(
      false,
    );
  });

  it("pasa a plan con 2 personas", () => {
    expect(becomesPlan(1)).toBe(false);
    expect(becomesPlan(2)).toBe(true);
  });

  it("textos", () => {
    expect(
      cravingText(
        { emoji: "🍺", what: "una caña", where: "el centro", startsAt: "2026-12-08T13:00:00Z" },
        now,
      ),
    ).toBe("🍺 Me apetece una caña hoy sobre las 14:00 por el centro");
    expect(cravingText({ what: "un café", startsAt: "2026-12-09T08:00:00Z" }, now)).toBe(
      "✨ Me apetece un café mañana sobre las 09:00",
    );
    expect(cravingPlanTitle("una caña")).toBe("Una caña");
  });

  it("valida", () => {
    const ok = cravingSchema.safeParse({
      what: "  una   caña ",
      time: "14:00",
      crewId: "8c93d956-f636-4a6d-8769-29ed1638458a",
    });
    expect(ok.success && ok.data.what).toBe("una caña");
    expect(cravingSchema.safeParse({ what: "x", time: "14:00", crewId: "x" }).success).toBe(false);
  });

  it("la cuadrilla es opcional (gente suelta o solo enlace)", () => {
    const r = cravingSchema.safeParse({ what: "Una caña", time: "14:00", crewId: "" });
    expect(r.success && r.data.crewId).toBe(null);
    expect(cravingSchema.safeParse({ what: "Una caña", time: "14:00" }).success).toBe(true);
    expect(
      cravingSchema.safeParse({ what: "Una caña", time: "14:00", crewId: "nope" }).success,
    ).toBe(false);
  });
});

import { describeEvent } from "@/lib/plans/events";
import { cravingMessage } from "@/lib/whatsapp/messages";

describe("me apetece: mensajes", () => {
  it("historial y WhatsApp", () => {
    expect(describeEvent("plan_created", "Ana", { from: "craving" }).text).toContain("Me apetece");
    expect(describeEvent("plan_created", "Ana", {}).text).toBe("Ana ha creado el plan");
    expect(cravingMessage("🍺 Me apetece una caña", "https://x/me-apetece/1")).toBe(
      "🍺 Me apetece una caña\n¿Quién se apunta? 👉 https://x/me-apetece/1",
    );
  });
});
