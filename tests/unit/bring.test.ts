import { describe, expect, it } from "vitest";

import {
  bringItemSchema,
  guessCategory,
  pendingSuggestions,
  summarize,
  summaryText,
} from "@/lib/bring";
import { PLAN_TEMPLATES } from "@/lib/plans/templates";

describe("guessCategory", () => {
  it.each([
    ["Cerveza", "bebida"],
    ["Coca-Cola", "bebida"],
    ["Hielo", "hielo"],
    ["Carbón", "utensilios"],
    ["Platos y vasos", "utensilios"],
    ["Pan", "comida"],
    ["Jamón", "comida"],
    ["Altavoz", "otros"],
  ])("%s → %s", (name, cat) => expect(guessCategory(name)).toBe(cat));
});

describe("sugerencias", () => {
  it("quita las que ya están, sin mirar mayúsculas ni tildes", () => {
    const bbq = PLAN_TEMPLATES.find((t) => t.key === "bbq")!.bringSuggestions!;
    const left = pendingSuggestions(bbq, ["carbon", "HIELO"]).map((s) => s.name);
    expect(left).not.toContain("Carbón");
    expect(left).not.toContain("Hielo");
    expect(left).toContain("Pan");
  });

  it("las plantillas con lista traen sugerencias", () => {
    for (const t of PLAN_TEMPLATES.filter((t) => t.modules.includes("bring_list"))) {
      expect(t.bringSuggestions?.length).toBeGreaterThan(3);
    }
  });
});

describe("resumen", () => {
  it("cuenta con dueño, sin dueño y hechos", () => {
    const s = summarize([
      { assignedParticipantId: "a", isDone: true },
      { assignedParticipantId: null, isDone: false },
      { assignedParticipantId: "b", isDone: false },
    ]);
    expect(s).toEqual({ total: 3, taken: 2, unassigned: 1, done: 1 });
    expect(summaryText(s)).toBe("2 de 3 con dueño · falta 1");
    expect(summaryText({ total: 2, taken: 2, unassigned: 0, done: 0 })).toBe(
      "Todo tiene dueño (2)",
    );
    expect(summaryText({ total: 0, taken: 0, unassigned: 0, done: 0 })).toBe("Lista vacía");
  });
});

describe("bringItemSchema", () => {
  it("limpia nombre y cantidad", () => {
    expect(bringItemSchema.parse({ name: "  Hielo  ", quantity: " " })).toEqual({
      name: "Hielo",
      quantity: null,
    });
    expect(bringItemSchema.safeParse({ name: "" }).success).toBe(false);
  });
});

describe("registry", () => {
  it("instala los módulos que trae la plantilla", async () => {
    const { templateModules, getModule } = await import("@/modules/registry");
    expect(templateModules("bbq")).toContain("bring_list");
    expect(templateModules("quick")).toEqual([]);
    expect(getModule("bring_list")?.name).toBeTruthy();
    expect(getModule("nope")).toBeNull();
  });
});
