import { describe, expect, it } from "vitest";

import {
  canDraw,
  drawSecretSanta,
  isValidDraw,
  santaMissing,
  santaPool,
  type Exclusion,
} from "@/lib/secret-santa";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe("amigo invisible", () => {
  it("entran los que tienen cuenta y no han dicho que no", () => {
    const people = [
      { id: "a", userId: "u1", rsvp: "going" },
      { id: "b", userId: "u2", rsvp: "not_going" },
      { id: "c", userId: null, rsvp: "pending" },
      { id: "d", userId: "u4", rsvp: "pending" },
    ];
    expect(santaPool(people)).toEqual(["a", "d"]);
    expect(santaMissing(people)).toEqual(["c"]);
  });

  it("siempre da un reparto válido, sin puntos fijos", () => {
    const ids = ["a", "b", "c", "d", "e", "f"];
    for (let seed = 1; seed < 200; seed++) {
      const draw = drawSecretSanta(ids, [], seeded(seed));
      expect(draw).not.toBeNull();
      expect(isValidDraw(ids, draw!)).toBe(true);
    }
  });

  it("respeta las exclusiones en los dos sentidos", () => {
    const ids = ["a", "b", "c", "d"];
    const ex: Exclusion[] = [
      ["a", "b"],
      ["c", "d"],
    ];
    for (let seed = 1; seed < 100; seed++) {
      const draw = drawSecretSanta(ids, ex, seeded(seed))!;
      expect(isValidDraw(ids, draw, ex)).toBe(true);
      expect(draw.get("a")).not.toBe("b");
      expect(draw.get("b")).not.toBe("a");
    }
  });

  it("detecta cuando es imposible", () => {
    const ids = ["a", "b", "c"];
    expect(
      canDraw(ids, [
        ["a", "b"],
        ["a", "c"],
      ]),
    ).toBe(false);
    expect(canDraw(["a", "b"])).toBe(false);
    expect(canDraw(ids)).toBe(true);
  });

  it("isValidDraw rechaza repartos tramposos", () => {
    const ids = ["a", "b", "c"];
    expect(
      isValidDraw(
        ids,
        new Map([
          ["a", "a"],
          ["b", "c"],
          ["c", "b"],
        ]),
      ),
    ).toBe(false);
    expect(
      isValidDraw(
        ids,
        new Map([
          ["a", "b"],
          ["b", "b"],
          ["c", "a"],
        ]),
      ),
    ).toBe(false);
    expect(
      isValidDraw(
        ids,
        new Map([
          ["a", "b"],
          ["b", "c"],
          ["c", "a"],
        ]),
      ),
    ).toBe(true);
  });
});
