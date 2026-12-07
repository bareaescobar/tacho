import { describe, expect, it } from "vitest";

import { createPlanSchema, uniqueNames } from "@/lib/plans/schema";
import {
  acceptsResponses,
  attendanceSummary,
  groupByRsvp,
  initialPlanStatus,
  isDrop,
  type Rsvp,
} from "@/lib/plans/status";
import { getTemplate, PLAN_TEMPLATES } from "@/lib/plans/templates";

describe("plantillas", () => {
  it("la por defecto es Rápido y no instala módulos", () => {
    expect(getTemplate(undefined).key).toBe("quick");
    expect(getTemplate("nope").key).toBe("quick");
    expect(getTemplate("quick").modules).toEqual([]);
  });
  it("claves únicas y emoji en todas", () => {
    expect(new Set(PLAN_TEMPLATES.map((t) => t.key)).size).toBe(PLAN_TEMPLATES.length);
    for (const t of PLAN_TEMPLATES) expect(t.emoji).not.toBe("");
  });
  it("barbacoa trae quién trae qué y gastos", () => {
    expect(getTemplate("bbq").modules).toEqual(["bring_list", "expenses"]);
  });
});

describe("estado del plan", () => {
  it("con fecha nace confirmado; sin fecha, borrador", () => {
    expect(initialPlanStatus("2026-12-12T13:00:00Z")).toBe("confirmed");
    expect(initialPlanStatus(null)).toBe("draft");
  });
  it("respuestas solo en planes vivos", () => {
    expect(acceptsResponses("confirmed")).toBe(true);
    expect(acceptsResponses("draft")).toBe(true);
    expect(acceptsResponses("cancelled")).toBe(false);
    expect(acceptsResponses("done")).toBe(false);
  });
});

describe("caídas", () => {
  it("de voy a no voy o quizá en plan confirmado", () => {
    expect(isDrop("going", "not_going", "confirmed")).toBe(true);
    expect(isDrop("partial", "maybe", "confirmed")).toBe(true);
  });
  it("no es caída en otros casos", () => {
    expect(isDrop("going", "not_going", "draft")).toBe(false);
    expect(isDrop("pending", "not_going", "confirmed")).toBe(false);
    expect(isDrop("maybe", "not_going", "confirmed")).toBe(false);
    expect(isDrop("going", "partial", "confirmed")).toBe(false);
  });
});

describe("asistencia", () => {
  const people: { rsvp: Rsvp }[] = [
    { rsvp: "going" },
    { rsvp: "partial" },
    { rsvp: "maybe" },
    { rsvp: "pending" },
    { rsvp: "pending" },
    { rsvp: "not_going" },
  ];
  it("agrupa", () => {
    const g = groupByRsvp(people);
    expect(g.going).toHaveLength(1);
    expect(g.pending).toHaveLength(2);
  });
  it("resume", () => {
    expect(attendanceSummary(people)).toBe("2 van · 1 quizá · 2 sin responder");
    expect(attendanceSummary([{ rsvp: "going" }])).toBe("1 va");
  });
});

describe("crear plan", () => {
  it("limpia el título y aplica valores por defecto", () => {
    const v = createPlanSchema.parse({ title: "  Cañas   en Triana " });
    expect(v).toMatchObject({
      title: "Cañas en Triana",
      templateKey: "quick",
      when: "undecided",
      guestNames: [],
    });
  });
  it("exige título y fecha si se elige fecha", () => {
    expect(createPlanSchema.safeParse({ title: " " }).success).toBe(false);
    expect(createPlanSchema.safeParse({ title: "Cena", when: "date" }).success).toBe(false);
  });
  it("quita invitados repetidos", () => {
    expect(uniqueNames(["Ana", "ana", "Ána ", "Luis", " "])).toEqual(["Ana", "Luis"]);
  });
});

import { describeEvent } from "@/lib/plans/events";

describe("historial", () => {
  it("describe creación, respuestas y caídas", () => {
    expect(describeEvent("plan_created", "Ana", {})).toEqual({
      text: "Ana ha creado el plan",
      tone: "neutral",
    });
    expect(
      describeEvent("rsvp_changed", "Luis", { to: "partial", note: "llego a las 22h" }),
    ).toEqual({
      text: "Luis va un rato («llego a las 22h»)",
      tone: "good",
    });
    expect(describeEvent("participant_dropped", null, { to: "not_going" })).toEqual({
      text: "Alguien se ha caído del plan",
      tone: "alert",
    });
  });
});
