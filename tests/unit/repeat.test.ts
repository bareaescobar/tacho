import { describe, expect, it } from "vitest";

import { repeatDraft } from "@/lib/plans/repeat";

const base = {
  plan: {
    title: "Pádel",
    template_key: "sport",
    starts_at: "2026-07-10T17:30:00Z",
    all_day: false,
    crew_id: "c1",
    max_participants: 4,
  },
  participants: [
    { userId: "me", name: "Yo", isMe: true, role: "organizer" },
    { userId: "u2", name: "Ana", isMe: false, role: "member" },
    { userId: null, name: "Primo", isMe: false, role: "guest" },
    { userId: null, name: "Primo", isMe: false, role: "guest" },
  ],
  officialPlace: { name: "Club", address: null },
};

describe("repetir plan", () => {
  it("copia título, tipo, hora en Madrid, gente, cuadrilla, plazas y sitio", () => {
    expect(repeatDraft(base)).toEqual({
      templateKey: "sport",
      title: "Pádel",
      time: "19:30",
      members: ["u2"],
      guestNames: ["Primo"],
      crewId: "c1",
      capacity: 4,
      place: { name: "Club", address: "" },
    });
  });
  it("sin hora si era de todo el día, y tipo desconocido → rápido", () => {
    const r = repeatDraft({
      ...base,
      plan: { ...base.plan, all_day: true, template_key: "raro" },
      officialPlace: null,
    });
    expect(r.time).toBe("");
    expect(r.templateKey).toBe("quick");
    expect(r.place).toEqual({ name: "", address: "" });
  });
});
