import { describe, expect, it } from "vitest";

import {
  capacity,
  capacityLabel,
  joinsAsSubstitute,
  missingLabel,
  parseCapacity,
  promotions,
  type SeatPerson,
} from "@/lib/sport";

const p = (id: string, rsvp: SeatPerson["rsvp"], isSubstitute = false, at = id): SeatPerson => ({
  id,
  rsvp,
  isSubstitute,
  respondedAt: `2026-12-0${at}T10:00:00Z`,
});

describe("deporte", () => {
  it("sin plazas no hay cupo", () => {
    expect(capacity([p("1", "going")], null)).toBeNull();
    expect(joinsAsSubstitute([], null, "x")).toBe(false);
    expect(promotions([p("1", "going", true)], null)).toEqual([]);
  });

  it("cuenta titulares, huecos y suplentes por orden de llegada", () => {
    const people = [
      p("1", "going"),
      p("2", "partial"),
      p("3", "maybe"),
      p("5", "going", true),
      p("4", "going", true),
    ];
    expect(capacity(people, 4)).toEqual({
      max: 4,
      playing: 2,
      missing: 2,
      full: false,
      substitutes: ["4", "5"],
    });
  });

  it("entra como suplente si ya está completo (sin contarse a sí mismo)", () => {
    const people = [p("1", "going"), p("2", "going"), p("3", "pending")];
    expect(joinsAsSubstitute(people, 2, "3")).toBe(true);
    expect(joinsAsSubstitute(people, 3, "3")).toBe(false);
    expect(joinsAsSubstitute(people, 2, "1")).toBe(false);
  });

  it("sube a los suplentes cuando se libera hueco", () => {
    const people = [
      p("1", "going"),
      p("2", "not_going"),
      p("4", "going", true),
      p("3", "going", true),
    ];
    expect(promotions(people, 2)).toEqual(["3"]);
    expect(promotions(people, 3)).toEqual(["3", "4"]);
    expect(promotions(people, 1)).toEqual([]);
  });

  it("textos", () => {
    expect(capacityLabel(capacity([p("1", "going"), p("2", "going"), p("3", "going")], 4)!)).toBe(
      "3/4 · falta uno",
    );
    expect(capacityLabel(capacity([p("1", "going")], 1 + 1)!)).toBe("1/2 · falta uno");
    expect(capacityLabel(capacity([p("1", "going"), p("2", "going")], 2)!)).toBe("2/2 · completo");
    expect(missingLabel(3)).toBe("faltan tres");
    expect(missingLabel(22)).toBe("faltan 22");
  });

  it("valida las plazas", () => {
    expect(parseCapacity("4")).toBe(4);
    expect(parseCapacity("1")).toBeNull();
    expect(parseCapacity("")).toBeNull();
    expect(parseCapacity(500)).toBeNull();
  });
});

import { buildWhatsAppMessage } from "@/lib/whatsapp/messages";
import { describeEvent } from "@/lib/plans/events";
import { planPushes, type PushContext } from "@/lib/push";

describe("deporte: mensajes", () => {
  const plan = { title: "Pádel", emoji: "🎾", startsAt: null, allDay: false };
  it("WhatsApp: falta uno", () => {
    const text = buildWhatsAppMessage("missing", plan, {
      link: "https://x/p/abc",
      missing: { count: 1, max: 4, playing: 3 },
    });
    expect(text).toContain("🎾 ¡Falta uno! · Pádel");
    expect(text).toContain("Vamos 3/4");
    expect(text).toContain("https://x/p/abc");
    expect(
      buildWhatsAppMessage("missing", plan, { missing: { count: 2, max: 4, playing: 2 } }),
    ).toContain("¡Faltan 2!");
  });

  it("historial", () => {
    expect(describeEvent("substitute_promoted", null, { name: "Eva" }).text).toContain("Eva sube");
    expect(describeEvent("spot_opened", null, { missing: 1 }).text).toContain("falta uno");
    expect(describeEvent("rsvp_changed", "Ana", { to: "going", substitute: true }).text).toContain(
      "de suplente",
    );
    expect(describeEvent("plan_updated", "Ana", { capacity_to: 4 }).text).toBe(
      "Ana ha puesto 4 plazas",
    );
    expect(describeEvent("plan_updated", "Ana", { memory: true, changes: ["title"] }).text).toBe(
      "Ana ha corregido el recuerdo",
    );
  });

  it("push: solo al suplente que entra", () => {
    const ctx: PushContext = {
      plan: {
        id: "p",
        title: "Pádel",
        emoji: "🎾",
        status: "confirmed",
        starts_at: null,
        all_day: false,
        place: null,
      },
      participants: [
        { user_id: "a", name: "Ana", rsvp: "going", role: "organizer" },
        { user_id: "e", name: "Eva", rsvp: "going", role: "guest" },
      ],
      prefs: [],
    };
    const out = planPushes(
      { type: "substitute_promoted", plan_id: "p", actor_id: null, payload: { user_id: "e" } },
      ctx,
    );
    expect(out.map((d) => d.userId)).toEqual(["e"]);
    expect(out[0].message.title).toContain("¡Hay hueco!");
  });
});
