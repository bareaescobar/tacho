import { describe, expect, it } from "vitest";

import {
  crewRecap,
  defaultRecapYear,
  madridYear,
  recapSeason,
  yearRecap,
  type RecapPlan,
} from "@/lib/recap";

const me = { key: "me", name: "Yo", isMe: true };
const ana = { key: "ana", name: "Ana", isMe: false };
const luis = { key: "luis", name: "Luis", isMe: false };

function plan(p: Partial<RecapPlan> & { id: string; startsAt: string }): RecapPlan {
  return {
    title: p.id,
    emoji: "🍺",
    status: "done",
    place: null,
    crewId: null,
    organizedByMe: false,
    myRsvp: "going",
    attendees: [me, ana],
    ...p,
  };
}

const now = new Date("2026-12-27T12:00:00Z");
const plans = [
  plan({ id: "a", startsAt: "2026-03-01T19:00:00Z", place: "Bar Paco", organizedByMe: true }),
  plan({
    id: "b",
    startsAt: "2026-03-15T19:00:00Z",
    place: "Bar Paco",
    attendees: [me, ana, luis],
  }),
  plan({
    id: "c",
    startsAt: "2026-07-01T19:00:00Z",
    emoji: "🎾",
    attendees: [me, luis],
    crewId: "c1",
  }),
  plan({ id: "cancel", startsAt: "2026-04-01T19:00:00Z", status: "cancelled" }),
  plan({ id: "notgo", startsAt: "2026-04-02T19:00:00Z", myRsvp: "not_going" }),
  plan({ id: "future", startsAt: "2026-12-30T19:00:00Z" }),
  plan({ id: "old", startsAt: "2025-06-01T19:00:00Z" }),
];

describe("resumen del año", () => {
  it("cuenta solo los planes pasados del año a los que fui", () => {
    const r = yearRecap({ plans, year: 2026, now, photos: 4, ratings: [5, 4], myDrops: 1 });
    expect(r.total).toBe(3);
    expect(r.organized).toBe(1);
    expect(r.busiestMonth).toEqual({ month: 2, count: 2 });
    expect(r.topEmoji).toEqual({ name: "🍺", count: 2 });
    expect(r.topPlace).toEqual({ name: "Bar Paco", count: 2 });
    expect(r.topPeople).toEqual([
      { name: "Ana", count: 2 },
      { name: "Luis", count: 2 },
    ]);
    expect(r.peopleCount).toBe(2);
    expect(r.first?.id).toBe("a");
    expect(r.last?.id).toBe("c");
    expect(r.avgRating).toBe(4.5);
    expect(r.photos).toBe(4);
  });

  it("año vacío", () => {
    const r = yearRecap({ plans, year: 2024, now });
    expect(r.total).toBe(0);
    expect(r.busiestMonth).toBeNull();
    expect(r.first).toBeNull();
    expect(r.avgRating).toBeNull();
  });

  it("el año se cuenta en hora de Madrid", () => {
    expect(madridYear("2025-12-31T23:30:00Z")).toBe(2026);
  });

  it("cuadrilla: el que nunca falla y el Premio Plantón solo si está activado", () => {
    const drops = [
      { planId: "c", personKey: "ana", name: "Ana" },
      { planId: "a", personKey: "luis", name: "Luis" },
    ];
    const on = crewRecap({ crewId: "c1", plans, drops, year: 2026, now, plantonEnabled: true });
    expect(on.total).toBe(1);
    expect(on.neverMisses).toEqual({ name: "Luis", count: 1 });
    expect(on.planton).toEqual({ name: "Ana", count: 1 });
    const off = crewRecap({ crewId: "c1", plans, drops, year: 2026, now, plantonEnabled: false });
    expect(off.planton).toBeNull();
  });

  it("qué año y cuándo se anuncia", () => {
    expect(defaultRecapYear(new Date("2027-01-10T12:00:00Z"))).toBe(2026);
    expect(defaultRecapYear(now)).toBe(2026);
    expect(recapSeason(now)).toBe(true);
    expect(recapSeason(new Date("2026-06-01T12:00:00Z"))).toBe(false);
  });
});
