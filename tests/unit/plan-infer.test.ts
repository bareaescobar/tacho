import { describe, expect, it } from "vitest";

import { inferTemplate } from "@/lib/plans/infer";

describe("inferTemplate", () => {
  it.each([
    ["Cañas en Triana", "quick"],
    ["Café con Ana", "quick"],
    ["Cena de Navidad", "dinner"],
    ["Comida del jueves", "dinner"],
    ["Barbacoa en el campo", "bbq"],
    ["Cena en casa de Rocío", "bbq"],
    ["Cumple de Tati", "birthday"],
    ["Escapada a la sierra", "trip"],
    ["Pádel del jueves", "sport"],
    ["Fútbol 7", "sport"],
    ["Feria de abril", "party"],
    ["Amigo invisible del curro", "secret_santa"],
  ])("«%s» → %s", (title, key) => {
    expect(inferTemplate(title)).toBe(key);
  });

  it("sin pistas no adivina", () => {
    expect(inferTemplate("Lo de siempre")).toBeNull();
    expect(inferTemplate("Canarias")).toBeNull();
    expect(inferTemplate("")).toBeNull();
  });
});
