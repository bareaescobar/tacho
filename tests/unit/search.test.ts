import { describe, expect, it } from "vitest";

import { searchPlans } from "@/lib/plans/search";

const plans = [
  {
    id: "1",
    title: "Cena en Triana",
    place: "Casa Cuesta",
    description: null,
    starts_at: "2026-01-01",
  },
  { id: "2", title: "Pádel", place: "Club Triana", description: null, starts_at: "2026-06-01" },
  { id: "3", title: "Cumple de Ana", place: null, description: "Tarta y cañas", starts_at: null },
];

describe("buscar planes", () => {
  it("sin tildes ni mayúsculas", () => {
    expect(searchPlans(plans, "PADEL").map((p) => p.id)).toEqual(["2"]);
  });
  it("título antes que sitio", () => {
    expect(searchPlans(plans, "triana").map((p) => p.id)).toEqual(["1", "2"]);
  });
  it("todas las palabras y también en la descripción", () => {
    expect(searchPlans(plans, "ana cañas").map((p) => p.id)).toEqual(["3"]);
    expect(searchPlans(plans, "cena padel")).toEqual([]);
  });
  it("vacío no devuelve nada", () => {
    expect(searchPlans(plans, "  ")).toEqual([]);
  });
});
