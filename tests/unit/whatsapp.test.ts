import { describe, expect, it } from "vitest";

import {
  buildWhatsAppMessage,
  secretSantaMessage,
  giftPotMessage,
  yearRecapMessage,
  extractWhatsAppGroupUrl,
  isWhatsAppGroupUrl,
  suggestGroupName,
  whatsappLink,
} from "@/lib/whatsapp/messages";

const now = new Date("2026-12-08T10:00:00Z");
const plan = {
  title: "Pádel",
  emoji: "🎾",
  startsAt: "2026-12-12T09:00:00Z",
  allDay: false,
  place: { name: "Club Pádel X", address: "Calle Betis 1, Sevilla" },
  whatsappGroupUrl: "https://chat.whatsapp.com/AbC123",
};

describe("buildWhatsAppMessage", () => {
  it("invitación con fecha, sitio, enlace y grupo", () => {
    const text = buildWhatsAppMessage("invite", plan, { link: "https://t.app/i/tok", now });
    expect(text.split("\n")).toEqual([
      "🎾 ¡Plan! Pádel",
      "📅 Sábado 12 dic · 10:00",
      `📍 Club Pádel X, Calle Betis 1, Sevilla → https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Club Pádel X, Calle Betis 1, Sevilla")}`,
      "👉 ¿Te apuntas? Responde aquí: https://t.app/i/tok",
      "💬 Grupo: https://chat.whatsapp.com/AbC123",
    ]);
  });

  it("invitación personal saluda y omite lo que no hay", () => {
    const text = buildWhatsAppMessage(
      "invite",
      { title: "Cañas", startsAt: null, allDay: false },
      { name: "Lucía", now },
    );
    expect(text).toBe("✨ ¡Hola, Lucía! ¡Plan! Cañas\n📅 Fecha por decidir");
  });

  it("avisos de cambio y recordatorio", () => {
    expect(buildWhatsAppMessage("placeChanged", plan, { now })).toMatch(
      /^🎾 Cambio de sitio · Pádel\n📍 Club Pádel X/,
    );
    expect(buildWhatsAppMessage("placeChanged", { ...plan, place: null }, { now })).toContain(
      "Sitio por decidir",
    );
    expect(buildWhatsAppMessage("timeChanged", plan, { now, link: "L" })).toMatch(
      /Cambio de hora · Pádel\n📅 Sábado 12 dic · 10:00[\s\S]*Toda la info: L$/,
    );
    expect(buildWhatsAppMessage("reminder", plan, { now, link: "L" })).toContain(
      "¿Vas? Responde aquí: L",
    );
  });
});

describe("whatsappLink", () => {
  it("elegir chat o persona concreta", () => {
    expect(whatsappLink("hola y adiós")).toBe("https://wa.me/?text=hola%20y%20adi%C3%B3s");
    expect(whatsappLink("hola", "+34600111222")).toBe("https://wa.me/34600111222?text=hola");
  });
});

describe("grupo de WhatsApp", () => {
  it("sugiere un nombre corto", () => {
    expect(suggestGroupName(plan)).toBe("🎾 Pádel sáb 12");
    expect(suggestGroupName({ title: "Cañas", startsAt: null })).toBe("Cañas");
    expect(suggestGroupName({ title: "x".repeat(60), startsAt: null })).toHaveLength(40);
  });

  it("valida y extrae el enlace del grupo", () => {
    expect(isWhatsAppGroupUrl("https://chat.whatsapp.com/AbC123")).toBe(true);
    expect(isWhatsAppGroupUrl("https://chat.whatsapp.com/")).toBe(false);
    expect(isWhatsAppGroupUrl("http://evil.com/chat.whatsapp.com/x")).toBe(false);
    expect(extractWhatsAppGroupUrl("Únete a mi grupo: https://chat.whatsapp.com/Zx9 ¡ven!")).toBe(
      "https://chat.whatsapp.com/Zx9",
    );
    expect(extractWhatsAppGroupUrl("nada")).toBeNull();
  });
});

describe("avisos de votación", () => {
  it("fecha fijada y a votar", () => {
    expect(buildWhatsAppMessage("dateFixed", plan, { now, link: "L" }).split("\n")[0]).toBe(
      "🎾 Fecha fijada · Pádel",
    );
    expect(
      buildWhatsAppMessage("pollOpen", plan, {
        link: "L",
        poll: { question: "¿Qué día?", options: ["Sábado", "Domingo"] },
      }),
    ).toBe("🎾 ¡A votar! · Pádel\n🗳️ ¿Qué día?\n• Sábado\n• Domingo\n👉 Vota aquí: L");
  });
});

describe("resumen de gastos", () => {
  it("total y transferencias, o todo saldado", async () => {
    const { buildWhatsAppMessage } = await import("@/lib/whatsapp/messages");
    const plan = { title: "Barbacoa", emoji: "🔥", startsAt: null, allDay: false };
    const text = buildWhatsAppMessage("expenses", plan, {
      link: "https://t.app/p/x",
      expenses: { total: "90,00 €", transfers: [{ from: "Luis", to: "Ana", amount: "30,00 €" }] },
    });
    expect(text).toBe(
      "🔥 Cuentas · Barbacoa\n💶 Total: 90,00 €\nPara quedar en paz:\n• Luis → Ana: 30,00 €\n👉 Detalle: https://t.app/p/x",
    );
    expect(
      buildWhatsAppMessage("expenses", plan, { expenses: { total: "90,00 €", transfers: [] } }),
    ).toContain("✅ Todo saldado");
  });
});

describe("resultado de la ruleta", () => {
  it("una persona o equipos", async () => {
    const { buildWhatsAppMessage } = await import("@/lib/whatsapp/messages");
    const plan = { title: "Fútbol", emoji: "⚽", startsAt: null, allDay: false };
    expect(
      buildWhatsAppMessage("raffle", plan, { raffle: { title: "¿Quién conduce?", winner: "Ana" } }),
    ).toBe("⚽ Ruleta · Fútbol\n🎲 ¿Quién conduce?\n👉 Le ha tocado a Ana");
    expect(
      buildWhatsAppMessage("raffle", plan, {
        raffle: { title: "Equipos", teams: [["Ana", "Luis"], ["Eva"]] },
      }),
    ).toContain("Equipo 1: Ana, Luis\nEquipo 2: Eva");
  });
});

describe("invitación a cuadrilla", () => {
  it("con nombre, emoji y enlace", async () => {
    const { crewInviteMessage } = await import("@/lib/whatsapp/messages");
    expect(crewInviteMessage({ name: "Los del pádel", emoji: "🎾" }, "https://t.app/c/abc")).toBe(
      "🎾 ¡Únete a «Los del pádel» en Tacho! Así quedamos sin perdernos nada.\n👉 https://t.app/c/abc",
    );
  });
});

describe("mensaje del amigo invisible", () => {
  it("incluye presupuesto y fecha solo si los hay", () => {
    expect(secretSantaMessage("Reyes", "https://x/p/1", { budget: "20,00 €", date: "6 ene" })).toBe(
      "🎁 ¡Amigo invisible «Reyes»!\n💶 Presupuesto: 20,00 €\n📅 Entrega: 6 ene\nEntra, apúntate y escribe tu lista de deseos 👉 https://x/p/1",
    );
    expect(secretSantaMessage("Reyes", "L").split("\n")).toHaveLength(2);
  });
});

describe("mensaje del resumen del año", () => {
  it("solo lo que hay", () => {
    expect(yearRecapMessage({ year: 2026, total: 12, topPlace: "Bar Paco" })).toBe(
      "🎉 Mi 2026 en Tacho: 12 planes\n📍 Sitio estrella: Bar Paco\n¡A por más el año que viene! 🍻",
    );
    expect(yearRecapMessage({ year: 2026, total: 1 })).toContain("1 plan\n");
  });
});

describe("giftPotMessage", () => {
  it("con todo", () => {
    expect(
      giftPotMessage({
        title: "Cumple de Edu",
        honoree: "Edu",
        gift: "Unas zapatillas",
        perPerson: "15,00 €",
        collector: "Ana",
        link: "https://x/plan/1",
      }),
    ).toBe(
      "🤫 Bote para el regalo de Edu («Cumple de Edu»)\n🎁 Regalo: Unas zapatillas\n💶 Toca a 15,00 € por cabeza\n🙋 Lo recoge: Ana\nMarca que has puesto tu parte aquí 👉 https://x/plan/1\n¡Que no se entere nadie! 🙊",
    );
  });
  it("mínimo", () => {
    expect(giftPotMessage({ title: "Cumple", link: "L" })).toBe(
      "🤫 Bote para el regalo («Cumple»)\nMarca que has puesto tu parte aquí 👉 L\n¡Que no se entere nadie! 🙊",
    );
  });
});
