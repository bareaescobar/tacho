import { describe, expect, it } from "vitest";

import { guessKeyInfoIcon, keyInfoHref, toKeyInfoIcon } from "@/lib/plans/key-info";
import { planSummaryText } from "@/lib/plans/summary";
import { getTemplate } from "@/lib/plans/templates";

describe("info clave", () => {
  it("enlaces para teléfonos y webs", () => {
    expect(keyInfoHref("956 00 00 00")).toBe("tel:956000000");
    expect(keyInfoHref("+34 600 11 22 33")).toBe("tel:+34600112233");
    expect(keyInfoHref("https://club.example.com/reserva")).toBe(
      "https://club.example.com/reserva",
    );
    expect(keyInfoHref("Pista 3")).toBeNull();
    expect(keyInfoHref("4512#")).toBeNull();
  });
  it("adivina el icono", () => {
    expect(guessKeyInfoIcon("Código puerta")).toBe("key");
    expect(guessKeyInfoIcon("Wifi")).toBe("wifi");
    expect(guessKeyInfoIcon("Pista")).toBe("hash");
    expect(guessKeyInfoIcon("Lo que sea")).toBe("pin");
    expect(toKeyInfoIcon("rm -rf")).toBe("pin");
  });
  it("sugerencias por plantilla", () => {
    expect(getTemplate("sport").keyInfo?.map((k) => k.label)).toEqual([
      "Pista",
      "Club",
      "Reservado por",
    ]);
    expect(getTemplate("quick").keyInfo).toBeUndefined();
  });
});

describe("resumen del plan", () => {
  it("incluye fecha, lugar con mapa e info clave", () => {
    const text = planSummaryText({
      title: "Pádel",
      emoji: "🎾",
      startsAt: "2026-12-12T09:00:00Z",
      allDay: false,
      place: { name: "Club Triana", address: "Calle Betis 1", notes: "Entrada por detrás" },
      keyInfo: [{ label: "Pista", value: "3" }],
      now: new Date("2026-12-10T17:00:00Z"),
    });
    expect(text).toBe(
      [
        "🎾 Pádel",
        "📅 Sábado 12 dic · 10:00",
        "📍 Club Triana · Calle Betis 1",
        "   Entrada por detrás",
        `   https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Club Triana, Calle Betis 1")}`,
        "📌 Pista: 3",
      ].join("\n"),
    );
  });
  it("sin lugar ni fecha", () => {
    expect(planSummaryText({ title: "Cañas", startsAt: null, allDay: false })).toBe(
      "Cañas\n📅 Fecha por decidir",
    );
  });
});
