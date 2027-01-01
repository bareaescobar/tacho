import { describe, expect, it } from "vitest";

import { alreadyInvited, applyCrew, crewSchema, removeCrew } from "@/lib/crews";

describe("cuadrillas", () => {
  it("valida nombre y emoji", () => {
    expect(crewSchema.parse({ name: "  Los   del pádel ", emoji: "🎾" })).toEqual({
      name: "Los del pádel",
      emoji: "🎾",
    });
    expect(crewSchema.safeParse({ name: " " }).success).toBe(false);
    expect(crewSchema.safeParse({ name: "x".repeat(41) }).success).toBe(false);
  });

  it("añade y quita los miembros de la cuadrilla", () => {
    expect(applyCrew(["a"], ["a", "b", "me"], "me")).toEqual(["a", "b"]);
    expect(removeCrew(["a", "b", "c"], ["a", "b"])).toEqual(["c"]);
  });
});

describe("alreadyInvited", () => {
  const invited = { memberNames: ["Álvaro"], guestNames: ["Chiara"] };
  it("detecta a quien ya va, sin tildes ni mayúsculas", () => {
    expect(alreadyInvited("alvaro", invited)).toBe(true);
    expect(alreadyInvited(" CHIARA ", invited)).toBe(true);
  });
  it("deja pasar a gente nueva", () => {
    expect(alreadyInvited("Luis", invited)).toBe(false);
    expect(alreadyInvited("  ", invited)).toBe(false);
  });
});
