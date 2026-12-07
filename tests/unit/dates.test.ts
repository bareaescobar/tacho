import { describe, expect, it } from "vitest";

import { formatPlanDate, madridDateKey, resolveWhen, shortcutDay } from "@/lib/dates";

// Jueves 10 dic 2026, 18:00 en Madrid (17:00 UTC).
const NOW = new Date("2026-12-10T17:00:00Z");

describe("formatPlanDate", () => {
  it("sin fecha", () => expect(formatPlanDate(null)).toBe("Fecha por decidir"));
  it("hoy y mañana con hora de Madrid", () => {
    expect(formatPlanDate("2026-12-10T20:00:00Z", { now: NOW })).toBe("Hoy · 21:00");
    expect(formatPlanDate("2026-12-11T13:00:00Z", { now: NOW })).toBe("Mañana · 14:00");
  });
  it("día de la semana en español", () => {
    expect(formatPlanDate("2026-12-12T13:00:00Z", { now: NOW })).toBe("Sábado 12 dic · 14:00");
    expect(formatPlanDate("2026-12-12T13:00:00Z", { now: NOW, short: true })).toBe(
      "Sáb 12 dic · 14:00",
    );
  });
  it("todo el día y otro año", () => {
    expect(formatPlanDate("2027-01-15T23:00:00Z", { now: NOW, allDay: true })).toBe(
      "Sábado 16 ene 2027",
    );
  });
  it("cruce de medianoche en Madrid", () => {
    // 23:30 UTC del 10 = 00:30 del 11 en Madrid → mañana.
    expect(formatPlanDate("2026-12-10T23:30:00Z", { now: NOW })).toBe("Mañana · 00:30");
  });
});

describe("shortcutDay", () => {
  it("hoy, mañana y este finde", () => {
    expect(shortcutDay("today", NOW)).toBe("2026-12-10");
    expect(shortcutDay("tomorrow", NOW)).toBe("2026-12-11");
    expect(shortcutDay("weekend", NOW)).toBe("2026-12-12");
  });
  it("si ya es finde, es hoy", () => {
    expect(shortcutDay("weekend", new Date("2026-12-13T10:00:00Z"))).toBe("2026-12-13");
  });
  it("usa el día de Madrid, no el UTC", () => {
    // 23:30 UTC del jueves = viernes 00:30 en Madrid.
    expect(shortcutDay("today", new Date("2026-12-10T23:30:00Z"))).toBe("2026-12-11");
  });
});

describe("resolveWhen", () => {
  it("con hora en invierno (UTC+1)", () => {
    expect(resolveWhen({ shortcut: "today", time: "21:00" }, NOW)).toEqual({
      startsAt: "2026-12-10T20:00:00.000Z",
      allDay: false,
    });
  });
  it("con hora en verano (UTC+2)", () => {
    expect(
      resolveWhen({ shortcut: "date", date: "2027-07-04", time: "14:30" }, NOW)?.startsAt,
    ).toBe("2027-07-04T12:30:00.000Z");
  });
  it("sin hora es todo el día", () => {
    const r = resolveWhen({ shortcut: "weekend" }, NOW)!;
    expect(r.allDay).toBe(true);
    expect(madridDateKey(r.startsAt)).toBe("2026-12-12");
  });
  it("valores no válidos", () => {
    expect(resolveWhen({ shortcut: "date" }, NOW)).toBeNull();
    expect(resolveWhen({ shortcut: "date", date: "2026-02-31" }, NOW)).toBeNull();
    expect(resolveWhen({ shortcut: "today", time: "25:00" }, NOW)).toBeNull();
  });
});

import { recentChangeLabel } from "@/lib/dates";

describe("recentChangeLabel", () => {
  const now = new Date("2026-12-10T17:00:00Z");
  it("formatos", () => {
    expect(recentChangeLabel(null, now)).toBeNull();
    expect(recentChangeLabel("2026-12-10T16:59:40Z", now)).toBe("Cambiado ahora mismo");
    expect(recentChangeLabel("2026-12-10T16:35:00Z", now)).toBe("Cambiado hace 25 min");
    expect(recentChangeLabel("2026-12-10T15:00:00Z", now)).toBe("Cambiado hace 2 h");
    expect(recentChangeLabel("2026-12-09T15:00:00Z", now)).toBe("Cambiado hace 1 día");
  });
  it("pasadas 72 h ya no se muestra", () => {
    expect(recentChangeLabel("2026-12-07T16:00:00Z", now)).toBeNull();
  });
});
