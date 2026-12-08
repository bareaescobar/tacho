import { describe, expect, it } from "vitest";

import {
  dayLabel,
  defaultDay,
  groupByDay,
  monthGrid,
  monthLabel,
  monthRange,
  parseDay,
  parseMonth,
  shiftMonth,
} from "@/lib/calendar";

const now = new Date("2026-12-08T10:00:00Z");

describe("calendario", () => {
  it("lee el mes y el día de la URL", () => {
    expect(parseMonth("2027-01", now)).toBe("2027-01");
    expect(parseMonth("2027-13", now)).toBe("2026-12");
    expect(parseMonth(undefined, now)).toBe("2026-12");
    expect(parseDay("2026-12-15")).toBe("2026-12-15");
    expect(parseDay("2026-02-30")).toBeNull();
    expect(parseDay("hoy")).toBeNull();
  });

  it("cambia de mes y lo nombra en español", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(monthLabel("2026-12")).toBe("Diciembre 2026");
    expect(dayLabel("2026-12-15")).toBe("Martes 15 de diciembre");
  });

  it("rejilla de lunes a domingo", () => {
    const weeks = monthGrid("2026-12", now);
    // 1 dic 2026 es martes: la primera semana empieza el lunes 30 nov.
    expect(weeks[0][0]).toMatchObject({ key: "2026-11-30", inMonth: false });
    expect(weeks[0][1]).toMatchObject({ key: "2026-12-01", inMonth: true, day: 1 });
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(
      weeks
        .flat()
        .filter((d) => d.isToday)
        .map((d) => d.key),
    ).toEqual(["2026-12-08"]);
    expect(weeks.flat().filter((d) => d.inMonth)).toHaveLength(31);
  });

  it("rango del mes en hora de Madrid", () => {
    expect(monthRange("2026-12")).toEqual({
      from: "2026-11-30T23:00:00.000Z",
      to: "2026-12-31T23:00:00.000Z",
    });
    // Cambio de hora: julio va en UTC+2.
    expect(monthRange("2026-07").from).toBe("2026-06-30T22:00:00.000Z");
  });

  it("agrupa por día de Madrid y ordena por hora", () => {
    const map = groupByDay([
      { id: "b", startsAt: "2026-12-15T20:00:00Z" },
      { id: "a", startsAt: "2026-12-15T09:00:00Z" },
      { id: "c", startsAt: "2026-12-15T23:30:00Z" }, // ya es día 16 en Madrid
      { id: "d", startsAt: null },
    ]);
    expect(map.get("2026-12-15")?.map((p) => p.id)).toEqual(["a", "b"]);
    expect(map.get("2026-12-16")?.map((p) => p.id)).toEqual(["c"]);
  });

  it("elige el día que se abre", () => {
    expect(defaultDay("2026-12", "2026-12-20", [], now)).toBe("2026-12-20");
    expect(defaultDay("2026-12", "2027-01-02", [], now)).toBe("2026-12-08");
    expect(defaultDay("2027-01", null, ["2027-01-10", "2027-01-03"], now)).toBe("2027-01-03");
    expect(defaultDay("2027-02", null, [], now)).toBe("2027-02-01");
  });
});

describe("nuevo plan desde el calendario", () => {
  it("el borrador trae el día elegido", async () => {
    const { draftWithCrew } = await import("@/components/plan/create/draft");
    expect(draftWithCrew([], undefined, undefined, "2026-12-20")).toMatchObject({
      when: "date",
      date: "2026-12-20",
    });
    expect(draftWithCrew([]).date).toBe("");
  });
});
