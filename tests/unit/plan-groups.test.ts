import { describe, expect, it } from "vitest";

import { groupPlans, planGroupKey, toPlansView } from "@/lib/plans/groups";

// Miércoles 9 de diciembre de 2026, 18:00 en Madrid.
const now = new Date("2026-12-09T17:00:00Z");
const p = (id: string, starts_at: string | null) => ({ plan: { id, starts_at } });

describe("planGroupKey", () => {
  it("hoy, esta semana (hasta el domingo), más adelante y sin fecha", () => {
    expect(planGroupKey("2026-12-09T21:00:00Z", now)).toBe("today");
    expect(planGroupKey("2026-12-09T23:30:00Z", now)).toBe("week"); // ya es jueves en Madrid
    expect(planGroupKey("2026-12-13T12:00:00Z", now)).toBe("week");
    expect(planGroupKey("2026-12-14T12:00:00Z", now)).toBe("later");
    expect(planGroupKey(null, now)).toBe("undated");
  });

  it("el domingo, mañana lunes sigue contando como «esta semana»", () => {
    const sunday = new Date("2026-12-13T18:00:00Z");
    expect(planGroupKey("2026-12-14T18:00:00Z", sunday)).toBe("week");
    expect(planGroupKey("2026-12-15T18:00:00Z", sunday)).toBe("later");
  });
});

describe("groupPlans", () => {
  it("agrupa en orden, sin grupos vacíos y sin los excluidos", () => {
    const groups = groupPlans(
      [
        p("a", "2026-12-20T10:00:00Z"),
        p("b", null),
        p("c", "2026-12-10T10:00:00Z"),
        p("d", "2026-12-11T10:00:00Z"),
      ],
      new Set(["d"]),
      now,
    );
    expect(groups.map((g) => [g.title, g.plans.map((x) => x.plan.id)])).toEqual([
      ["Esta semana", ["c"]],
      ["Más adelante", ["a"]],
      ["Sin fecha", ["b"]],
    ]);
  });
});

describe("toPlansView", () => {
  it("solo acepta lista o calendario", () => {
    expect(toPlansView("calendario")).toBe("calendario");
    expect(toPlansView("lista")).toBe("lista");
    expect(toPlansView("mes")).toBeNull();
    expect(toPlansView(undefined)).toBeNull();
  });
});
