import { describe, expect, it } from "vitest";

import { bestOptionIds, createPollSchema, optionLabel, tally } from "@/lib/polls";

describe("recuento", () => {
  it("Sí vale 2 y Si hace falta 1", () => {
    expect(tally(["yes", "maybe", "no", "yes"])).toEqual({ yes: 2, maybe: 1, no: 1, score: 5 });
    expect(tally([])).toEqual({ yes: 0, maybe: 0, no: 0, score: 0 });
  });

  it("elige la mejor opción y desempata por Sí y luego por No", () => {
    expect(
      bestOptionIds([
        { id: "a", answers: ["yes", "maybe"] },
        { id: "b", answers: ["yes", "yes"] },
        { id: "c", answers: ["no"] },
      ]),
    ).toEqual(["b"]);
    expect(
      bestOptionIds([
        { id: "a", answers: ["yes", "maybe", "maybe"] }, // 4
        { id: "b", answers: ["yes", "yes"] }, // 4, más síes
      ]),
    ).toEqual(["b"]);
    expect(
      bestOptionIds([
        { id: "a", answers: ["yes", "no"] },
        { id: "b", answers: ["yes"] },
      ]),
    ).toEqual(["b"]);
    expect(
      bestOptionIds([
        { id: "a", answers: ["yes"] },
        { id: "b", answers: ["yes"] },
      ]),
    ).toEqual(["a", "b"]);
  });

  it("sin votos a favor no hay mejor", () => {
    expect(
      bestOptionIds([
        { id: "a", answers: ["no"] },
        { id: "b", answers: [] },
      ]),
    ).toEqual([]);
  });

  it("etiqueta de fecha en formato humano", () => {
    const now = new Date("2026-12-08T10:00:00Z");
    expect(
      optionLabel({ label: null, starts_at: "2026-12-12T09:00:00Z", all_day: false }, now),
    ).toBe("Sábado 12 dic · 10:00");
    expect(optionLabel({ label: "Playa", starts_at: null, all_day: false })).toBe("Playa");
  });
});

describe("createPollSchema", () => {
  it("fechas: ignora huecos vacíos, ordena y pasa a UTC desde Madrid", () => {
    const v = createPollSchema.parse({
      kind: "date",
      question: "",
      dates: [
        { date: "2026-12-13", time: "" },
        { date: "", time: "" },
        { date: "2026-12-12", time: "10:00" },
      ],
    });
    expect(v).toEqual({
      kind: "date",
      question: null,
      options: [
        { starts_at: "2026-12-12T09:00:00.000Z", all_day: false },
        { starts_at: "2026-12-12T23:00:00.000Z", all_day: true },
      ],
    });
  });

  it("fechas: al menos dos, sin repetir", () => {
    expect(
      createPollSchema.safeParse({ kind: "date", dates: [{ date: "2026-12-12" }] }).success,
    ).toBe(false);
    expect(
      createPollSchema.safeParse({
        kind: "date",
        dates: [{ date: "2026-12-12" }, { date: "2026-12-12" }],
      }).success,
    ).toBe(false);
    expect(
      createPollSchema.safeParse({
        kind: "date",
        dates: [{ date: "2026-12-12", time: "25:00" }, { date: "2026-12-13" }],
      }).success,
    ).toBe(false);
  });

  it("sitios: ids sin repetir", () => {
    const a = "6f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f";
    const b = "7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f";
    expect(createPollSchema.parse({ kind: "place", places: [a, b, a] }).options).toEqual([
      { place_id: a },
      { place_id: b },
    ]);
    expect(createPollSchema.safeParse({ kind: "place", places: [a, a] }).success).toBe(false);
  });

  it("genérica: pregunta obligatoria y opciones distintas", () => {
    expect(
      createPollSchema.parse({
        kind: "generic",
        question: " ¿Dónde  cenamos? ",
        labels: ["Pizza", " ", "Sushi"],
      }),
    ).toEqual({
      kind: "generic",
      question: "¿Dónde cenamos?",
      options: [{ label: "Pizza" }, { label: "Sushi" }],
    });
    expect(
      createPollSchema.safeParse({ kind: "generic", question: "", labels: ["a", "b"] }).success,
    ).toBe(false);
    expect(
      createPollSchema.safeParse({ kind: "generic", question: "x", labels: ["Pizza", "pizza"] })
        .success,
    ).toBe(false);
  });
});
