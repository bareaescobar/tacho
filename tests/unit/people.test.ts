import { describe, expect, it } from "vitest";

import {
  aYearAgo,
  agoLabel,
  goalDue,
  goalLabel,
  isGoalDays,
  personStats,
  type SharedPlan,
} from "@/lib/people";
import { fillLine } from "@/lib/voice/pick";

const now = new Date("2026-12-08T12:00:00Z");
const plan = (
  id: string,
  startsAt: string | null,
  extra: Partial<SharedPlan> = {},
): SharedPlan => ({
  id,
  title: id,
  emoji: null,
  templateKey: "dinner",
  startsAt,
  status: "done",
  myRating: null,
  ...extra,
});

describe("ficha de persona", () => {
  const plans = [
    plan("a", "2026-11-20T20:00:00Z", { myRating: 5, templateKey: "sport" }),
    plan("b", "2026-03-01T20:00:00Z", { myRating: 4 }),
    plan("c", "2025-12-07T20:00:00Z", { myRating: 2 }),
    plan("d", "2026-12-20T20:00:00Z", { status: "confirmed" }),
    plan("e", "2026-10-01T20:00:00Z", { status: "cancelled", myRating: 1 }),
    plan("f", null),
  ];

  it("estadísticas", () => {
    const s = personStats(plans, now);
    expect(s.thisYear).toBe(2);
    expect(s.total).toBe(3);
    expect(s.last?.id).toBe("a");
    expect(s.next?.id).toBe("d");
    expect(s.types).toEqual([
      { key: "dinner", count: 2 },
      { key: "sport", count: 1 },
    ]);
    expect(s.avgRating).toBe(3.7);
  });

  it("sin planes", () => {
    expect(personStats([], now)).toMatchObject({
      total: 0,
      last: null,
      avgRating: null,
      types: [],
    });
  });
});

describe("frecuencia deseada", () => {
  const goal = { everyDays: 14, createdAt: "2026-11-01T10:00:00Z" };
  it("toca si ha pasado el plazo y no hay plan a la vista", () => {
    const last = plan("a", "2026-11-20T20:00:00Z");
    expect(goalDue(goal, { last, next: null }, now)).toEqual({ due: true, daysSince: 18 });
    expect(goalDue({ ...goal, everyDays: 30 }, { last, next: null }, now).due).toBe(false);
    expect(goalDue(goal, { last, next: plan("d", "2026-12-20T20:00:00Z") }, now).due).toBe(false);
  });
  it("sin planes cuenta desde que pusiste el objetivo", () => {
    expect(goalDue(goal, { last: null, next: null }, now)).toEqual({ due: true, daysSince: null });
    expect(
      goalDue({ ...goal, createdAt: "2026-12-01T10:00:00Z" }, { last: null, next: null }, now).due,
    ).toBe(false);
  });
  it("textos", () => {
    expect(goalLabel(14)).toBe("cada 2 semanas");
    expect(isGoalDays(30)).toBe(true);
    expect(isGoalDays(31)).toBe(false);
    expect(agoLabel(1)).toBe("un día");
    expect(agoLabel(18)).toBe("3 semanas");
    expect(agoLabel(32)).toBe("un mes");
    expect(agoLabel(400)).toBe("un año");
    expect(fillLine("¿Ver a {name}? Hace {ago} {x}", { name: "Ana", ago: "un mes" })).toBe(
      "¿Ver a Ana? Hace un mes {x}",
    );
  });
});

describe("hace un año", () => {
  it("planes de hace un año ± 3 días", () => {
    const list = [
      plan("si", "2025-12-07T20:00:00Z"),
      plan("borde", "2025-12-11T10:00:00Z"),
      plan("no", "2025-12-15T20:00:00Z"),
      plan("hoy", "2026-12-08T10:00:00Z"),
    ];
    expect(aYearAgo(list, now).map((p) => p.id)).toEqual(["si", "borde"]);
  });
});
