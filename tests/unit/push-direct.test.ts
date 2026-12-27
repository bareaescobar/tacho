import { describe, expect, it } from "vitest";

import { directPushMessage, directPushRecipients, isDirectPushEvent } from "@/lib/push/direct";

const crew = {
  type: "crew_added" as const,
  user_ids: ["u1", "u2", "u1"],
  payload: { crew_id: "c1", crew_name: "Borrachos", crew_emoji: "🍻", actor_name: "Edu" },
};

describe("avisos directos", () => {
  it("valida la forma del evento", () => {
    expect(isDirectPushEvent(crew)).toBe(true);
    expect(isDirectPushEvent({ ...crew, type: "otra" })).toBe(false);
    expect(isDirectPushEvent({ ...crew, user_ids: [1] })).toBe(false);
  });
  it("texto de cuadrilla", () => {
    const m = directPushMessage(crew);
    expect(m.title).toBe("🍻 Edu te ha metido en «Borrachos»");
    expect(m.url).toBe("/personas/cuadrilla/c1");
  });
  it("texto del sorteo, sin desvelar a nadie", () => {
    const m = directPushMessage({
      type: "santa_drawn",
      user_ids: ["u1"],
      payload: { santa_id: "s1", title: "Reyes" },
    });
    expect(m.title).toContain("Reyes");
    expect(m.url).toBe("/plan/s1#amigo-invisible");
  });
  it("sin duplicados y respeta quien no quiere invitaciones", () => {
    const prefs = [{ user_id: "u2", invites: false, drops: true, changes: true, reminders: true }];
    expect(directPushRecipients(crew, { prefs })).toEqual(["u1"]);
  });
});
