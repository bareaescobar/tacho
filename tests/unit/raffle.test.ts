import { describe, expect, it } from "vitest";

import { dealTeams, raffleOrder, raffleSchema, verifyRaffle } from "@/lib/raffle";

const id = (c: string) => `00000000-0000-4000-8000-00000000000${c}`;
const IDS = ["a", "b", "c", "d", "e"].map(id);
const SEED = "a1b2c3d4e5f60718293a4b5c6d7e8f90";

describe("ruleta verificable", () => {
  it("da el mismo orden que la función de la base de datos", async () => {
    // Vector sacado de: select public.raffle_order('<SEED>', array[a..e]::uuid[])
    expect(await raffleOrder(SEED, IDS)).toEqual(["c", "a", "b", "e", "d"].map(id));
  });

  it("no depende del orden de entrada y cambia con la semilla", async () => {
    expect(await raffleOrder(SEED, [...IDS].reverse())).toEqual(await raffleOrder(SEED, IDS));
    expect(await raffleOrder("otra", IDS)).not.toEqual(await raffleOrder(SEED, IDS));
  });

  it("reparte equipos en orden", () => {
    expect(dealTeams(["1", "2", "3", "4", "5"], 2)).toEqual([
      ["1", "3", "5"],
      ["2", "4"],
    ]);
  });

  it("verifica un sorteo y detecta uno amañado", async () => {
    const base = { seed: SEED, candidateIds: IDS, teamCount: null, teams: null };
    expect(await verifyRaffle({ ...base, kind: "pick", winnerId: id("c") })).toBe(true);
    expect(await verifyRaffle({ ...base, kind: "pick", winnerId: id("a") })).toBe(false);
    const teams = dealTeams(["c", "a", "b", "e", "d"].map(id), 2);
    expect(
      await verifyRaffle({ ...base, kind: "teams", winnerId: null, teamCount: 2, teams }),
    ).toBe(true);
  });

  it("valida el formulario", () => {
    expect(
      raffleSchema.safeParse({ title: "x", kind: "pick", candidates: [id("a")] }).success,
    ).toBe(false);
    expect(
      raffleSchema.safeParse({ title: "x", kind: "pick", candidates: [id("a"), id("b")] }).success,
    ).toBe(true);
    expect(
      raffleSchema.safeParse({
        title: "x",
        kind: "teams",
        teamCount: 3,
        candidates: [id("a"), id("b")],
      }).success,
    ).toBe(false);
  });
});
