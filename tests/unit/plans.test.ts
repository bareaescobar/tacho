import { describe, expect, it } from "vitest";

import {
  createPlanSchema,
  decodeGuest,
  encodeGuest,
  inviteResponseSchema,
  uniqueGuests,
  uniqueNames,
} from "@/lib/plans/schema";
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
      guests: [],
    });
  });
  it("exige título y fecha si se elige fecha", () => {
    expect(createPlanSchema.safeParse({ title: " " }).success).toBe(false);
    expect(createPlanSchema.safeParse({ title: "Cena", when: "date" }).success).toBe(false);
  });
  it("invitados con teléfono de la agenda", () => {
    const v = createPlanSchema.parse({
      title: "Cena",
      guests: [
        { name: "Ana", phone: "600 11 22 33" },
        { name: "Luis", phone: "123" },
      ],
    });
    expect(v.guests).toEqual([
      { name: "Ana", phone: "+34600112233" },
      { name: "Luis", phone: null },
    ]);
    expect(
      uniqueGuests([
        { name: "ana", phone: null },
        { name: "Ána", phone: "+34600112233" },
      ]),
    ).toEqual([{ name: "ana", phone: "+34600112233" }]);
    expect(decodeGuest(encodeGuest({ name: "Ana", phone: "+34600112233" }))).toEqual({
      name: "Ana",
      phone: "+34600112233",
    });
    expect(decodeGuest("Pepe")).toEqual({ name: "Pepe", phone: null });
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

import {
  dateChangeEvent,
  planPermissions,
  statusAfterDateChange,
  whenFieldsFromPlan,
} from "@/lib/plans/manage";

describe("editar plan", () => {
  const A = "2026-12-12T20:00:00Z";
  it("evento según el cambio de fecha", () => {
    expect(dateChangeEvent({ startsAt: null, allDay: false }, { startsAt: A, allDay: false })).toBe(
      "date_fixed",
    );
    expect(
      dateChangeEvent(
        { startsAt: A, allDay: false },
        { startsAt: "2026-12-12T21:00:00Z", allDay: false },
      ),
    ).toBe("time_changed");
    expect(
      dateChangeEvent(
        { startsAt: A, allDay: false },
        { startsAt: "2026-12-12T20:00:00.000Z", allDay: false },
      ),
    ).toBeNull();
    expect(dateChangeEvent({ startsAt: A, allDay: false }, { startsAt: null, allDay: false })).toBe(
      "time_changed",
    );
  });
  it("estado tras cambiar la fecha", () => {
    expect(statusAfterDateChange("draft", A)).toBe("confirmed");
    expect(statusAfterDateChange("confirmed", null)).toBe("draft");
    expect(statusAfterDateChange("proposed", A)).toBe("proposed");
  });
  it("precarga del formulario en hora de Madrid", () => {
    expect(whenFieldsFromPlan({ starts_at: A, all_day: false })).toEqual({
      when: "date",
      date: "2026-12-12",
      time: "21:00",
    });
    expect(whenFieldsFromPlan({ starts_at: "2026-12-11T23:00:00Z", all_day: true })).toEqual({
      when: "date",
      date: "2026-12-12",
      time: "",
    });
    expect(whenFieldsFromPlan({ starts_at: null, all_day: false }).when).toBe("undecided");
  });
  it("permisos", () => {
    expect(planPermissions("organizer", true, "confirmed")).toEqual({
      canEdit: true,
      canCancel: true,
      canReactivate: false,
      canDelete: true,
      canEditMemory: false,
    });
    expect(planPermissions("guest", false, "confirmed")).toEqual({
      canEdit: false,
      canCancel: false,
      canReactivate: false,
      canDelete: false,
      canEditMemory: false,
    });
    expect(planPermissions("co_organizer", false, "cancelled")).toEqual({
      canEdit: false,
      canCancel: false,
      canReactivate: true,
      canDelete: false,
      canEditMemory: false,
    });
    expect(planPermissions("organizer", true, "done").canEditMemory).toBe(true);
    expect(planPermissions("guest", false, "done").canEditMemory).toBe(false);
  });
  it("historial de cambios de fecha y cancelación", () => {
    const now = new Date("2026-12-10T17:00:00Z");
    expect(describeEvent("time_changed", "Ana", { to: A }, now).text).toBe(
      "Ana ha cambiado la fecha: Sábado 12 dic · 21:00",
    );
    expect(describeEvent("date_fixed", "Ana", { to: A }, now).text).toBe(
      "Ana ha fijado la fecha: Sábado 12 dic · 21:00",
    );
    expect(describeEvent("plan_reactivated", "Ana", {}).tone).toBe("good");
    expect(describeEvent("date_fixed", "Ana", { to: A }, now).tone).toBe("good");
  });
  it("historial de votaciones", () => {
    expect(describeEvent("poll_created", "Ana", { kind: "date", question: "¿Qué día?" }).text).toBe(
      "Ana ha abierto una votación de fecha: ¿Qué día?",
    );
    expect(
      describeEvent("poll_created", "Ana", { kind: "generic", question: "¿Pizza?" }).text,
    ).toBe("Ana ha abierto una votación: ¿Pizza?");
    expect(
      describeEvent("poll_closed", "Ana", { question: "¿Dónde cenamos?", winner: "Sushi" }).text,
    ).toBe("Ana ha cerrado la votación «¿Dónde cenamos?»: Sushi");
  });
});

describe("historial de lugares", () => {
  it("fijar, cambiar y proponer sitio", () => {
    expect(describeEvent("place_changed", "Ana", { from: null, to: "Bar Paco" })).toEqual({
      text: "Ana ha fijado el sitio: Bar Paco",
      tone: "good",
    });
    expect(describeEvent("place_changed", "Ana", { from: "Bar Paco", to: "Bar Manolo" })).toEqual({
      text: "Ana ha cambiado el sitio: ahora es en Bar Manolo",
      tone: "alert",
    });
    expect(describeEvent("place_added", "Luis", { name: "Casa Luis" }).text).toBe(
      "Luis ha propuesto un sitio: Casa Luis",
    );
    expect(describeEvent("key_info_changed", "Ana", { action: "added", label: "Pista" }).text).toBe(
      "Ana ha añadido a la info clave: Pista",
    );
  });
});

describe("inviteResponseSchema", () => {
  const base = { token: "abcdefghijKLMN_-", rsvp: "going" };
  it("enlace personal: basta con la respuesta", () => {
    const r = inviteResponseSchema.parse({ ...base, note: " ", who: "", name: "" });
    expect(r).toEqual({ ...base, note: null, who: null, name: null });
  });
  it("soy nuevo: exige nombre", () => {
    expect(inviteResponseSchema.safeParse({ ...base, who: "new" }).success).toBe(false);
    expect(inviteResponseSchema.parse({ ...base, who: "new", name: "  Ana   Ruiz " }).name).toBe(
      "Ana Ruiz",
    );
  });
  it("rechaza respuestas, tokens y personas no válidos", () => {
    expect(inviteResponseSchema.safeParse({ ...base, rsvp: "pending" }).success).toBe(false);
    expect(inviteResponseSchema.safeParse({ ...base, token: "x" }).success).toBe(false);
    expect(inviteResponseSchema.safeParse({ ...base, who: "otro" }).success).toBe(false);
  });
});

describe("historial: fotos y fin del plan", () => {
  it("describe photo_added, plan_done y module_added", () => {
    expect(describeEvent("photo_added", "Ana", { count: 3 }).text).toBe("Ana ha subido 3 fotos");
    expect(describeEvent("photo_added", "Ana", { count: 1 }).text).toBe("Ana ha subido una foto");
    expect(describeEvent("plan_done", null, {})).toEqual({
      text: "El plan ha terminado",
      tone: "good",
    });
    expect(describeEvent("plan_done", "Edu", {}).text).toBe("Edu ha dado el plan por terminado");
    expect(describeEvent("module_added", "Edu", { module: "bring_list" }).text).toBe(
      "Edu ha añadido «Quién trae qué»",
    );
  });
});

describe("hasStarted", () => {
  it("solo si tiene fecha pasada y no está cancelado", async () => {
    const { hasStarted } = await import("@/lib/plans/status");
    const now = new Date("2026-12-10T12:00:00Z");
    expect(hasStarted("2026-12-10T11:00:00Z", "confirmed", now)).toBe(true);
    expect(hasStarted("2026-12-10T13:00:00Z", "confirmed", now)).toBe(false);
    expect(hasStarted(null, "draft", now)).toBe(false);
    expect(hasStarted("2026-12-10T11:00:00Z", "cancelled", now)).toBe(false);
  });
});

describe("historial: gastos", () => {
  it("gasto apuntado y pagado", () => {
    expect(
      describeEvent("expense_added", "Ana", { description: "Carbón", amount_cents: 1250 }).text,
    ).toBe("Ana ha apuntado un gasto: Carbón (12,50 €)");
    expect(
      describeEvent("expense_settled", "Ana", { from: "Luis", to: "Ana", amount_cents: 500 }),
    ).toEqual({
      text: "Luis ha pagado 5,00 € a Ana",
      tone: "good",
    });
    expect(describeEvent("module_added", "Edu", { module: "expenses" }).text).toBe(
      "Edu ha añadido «Gastos»",
    );
  });
});

describe("invitados recordados", () => {
  it("sugiere invitados de otros planes sin repetir ni duplicar cuentas", async () => {
    const { pastGuestSuggestions, hasGuest } = await import("@/lib/plans/names");
    const past = [
      { name: "Ana", phone: null },
      { name: "ana ", phone: "+34600111222" },
      { name: "Luis", phone: null },
      { name: "Pepe", phone: null },
    ];
    expect(pastGuestSuggestions(past, ["Pepe"])).toEqual([
      { name: "Ana", phone: "+34600111222" },
      { name: "Luis", phone: null },
    ]);
    expect(hasGuest([{ name: "Álvaro", phone: null }], "alvaro")).toBe(true);
    expect(hasGuest([], "Ana")).toBe(false);
  });
});
