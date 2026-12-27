import { describe, expect, it } from "vitest";

import { potSummary, splitGoal } from "@/lib/gift-pot";

const people = [
  { id: "h", name: "Cumpleañero", rsvp: "going" },
  { id: "a", name: "Ana", rsvp: "going" },
  { id: "b", name: "Luis", rsvp: "maybe" },
  { id: "c", name: "Eva", rsvp: "not_going" },
];

describe("potSummary", () => {
  it("el del cumple no pone y los que no van tampoco", () => {
    const s = potSummary({ people, honoreeId: "h", paidIds: ["a"], perPersonCents: 1000 });
    expect(s.contributors.map((p) => p.id)).toEqual(["a", "b"]);
    expect(s.paid.map((p) => p.id)).toEqual(["a"]);
    expect(s.pending.map((p) => p.id)).toEqual(["b"]);
    expect(s.collectedCents).toBe(1000);
    expect(s.goalCents).toBe(2000);
    expect(s.progress).toBe(50);
  });
  it("si alguien que no va ya pagó, cuenta", () => {
    const s = potSummary({ people, honoreeId: "h", paidIds: ["c"], perPersonCents: 500 });
    expect(s.contributors.map((p) => p.id)).toEqual(["a", "b", "c"]);
    expect(s.collectedCents).toBe(500);
  });
  it("sin importe por persona no hay objetivo", () => {
    const s = potSummary({ people, honoreeId: null, paidIds: [], perPersonCents: null });
    expect(s.goalCents).toBeNull();
    expect(s.contributors).toHaveLength(3);
    expect(s.progress).toBe(0);
  });
});

describe("splitGoal", () => {
  it("redondea al euro hacia arriba", () => {
    expect(splitGoal(10000, 3)).toBe(3400);
    expect(splitGoal(6000, 3)).toBe(2000);
  });
  it("sin gente o sin total, nada", () => {
    expect(splitGoal(0, 3)).toBeNull();
    expect(splitGoal(1000, 0)).toBeNull();
  });
});
