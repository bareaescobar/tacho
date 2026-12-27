import { describe, expect, it } from "vitest";

import { isPushEvent, planPushes, type PushContext, type PushEvent } from "@/lib/push";
import { base64UrlToBytes, pushSupport } from "@/lib/push/device";

const now = new Date("2026-12-10T10:00:00Z");
const ctx: PushContext = {
  plan: {
    id: "p1",
    title: "Pádel",
    emoji: "🎾",
    status: "confirmed",
    starts_at: "2026-12-12T09:00:00Z",
    all_day: false,
    place: "Club Triana",
  },
  participants: [
    { user_id: "org", name: "Edu", rsvp: "going", role: "organizer" },
    { user_id: "ana", name: "Ana", rsvp: "going", role: "guest" },
    { user_id: "luis", name: "Luis", rsvp: "maybe", role: "guest" },
    { user_id: "eva", name: "Eva", rsvp: "not_going", role: "guest" },
    { user_id: "pepe", name: "Pepe", rsvp: "pending", role: "guest" },
  ],
  prefs: [],
};
const ev = (type: PushEvent["type"], actor: string | null, payload = {}): PushEvent => ({
  type,
  plan_id: "p1",
  actor_id: actor,
  payload,
});
const users = (list: { userId: string }[]) => list.map((d) => d.userId).sort();

describe("planPushes", () => {
  it("caída: organizadores y los que van, menos quien se cae; urgente", () => {
    const out = planPushes(ev("participant_dropped", "ana"), ctx, now);
    expect(users(out)).toEqual(["org"]);
    expect(out[0].message).toMatchObject({
      title: "😢 Ana se ha caído del plan",
      body: "🎾 Pádel · Sábado 12 dic · 10:00",
      url: "/plan/p1",
      urgent: true,
    });
    expect(users(planPushes(ev("participant_dropped", "org"), ctx, now))).toEqual(["ana"]);
  });

  it("cambio de sitio: a todos menos los que no van y quien lo cambia", () => {
    const out = planPushes(ev("place_changed", "org", { from: "Bar A", to: "Bar B" }), ctx, now);
    expect(users(out)).toEqual(["ana", "luis", "pepe"]);
    expect(out[0].message.title).toBe("📍 Cambio de sitio: ahora es en Bar B");
    // Fijar el primer sitio no es un cambio.
    expect(planPushes(ev("place_changed", "org", { from: null, to: "Bar B" }), ctx, now)).toEqual(
      [],
    );
  });

  it("cambio de hora y fecha fijada", () => {
    expect(planPushes(ev("time_changed", "org"), ctx, now)[0].message.title).toBe(
      "🕐 Cambio de hora: Sábado 12 dic · 10:00",
    );
    expect(users(planPushes(ev("date_fixed", "org"), ctx, now))).toEqual([
      "ana",
      "eva",
      "luis",
      "pepe",
    ]);
  });

  it("invitación solo a la persona invitada", () => {
    const out = planPushes(ev("invite", "org", { user_id: "pepe" }), ctx, now);
    expect(users(out)).toEqual(["pepe"]);
    expect(out[0].message.title).toBe("🎾 Edu te invita: Pádel");
  });

  it("recordatorios: los que van y, a las 24 h, los que no han respondido", () => {
    const day = planPushes(ev("reminder_24h", null), ctx, now);
    expect(users(day)).toEqual(["ana", "org", "pepe"]);
    expect(day.find((d) => d.userId === "pepe")!.message.title).toBe("🎾 ¿Vas a Pádel?");
    expect(users(planPushes(ev("reminder_2h", null), ctx, now))).toEqual(["ana", "org"]);
  });

  it("respeta las preferencias y no avisa de planes cancelados", () => {
    const withPrefs = {
      ...ctx,
      prefs: [{ user_id: "ana", invites: true, drops: true, changes: false, reminders: true }],
    };
    expect(users(planPushes(ev("date_fixed", "org"), withPrefs, now))).not.toContain("ana");
    expect(
      planPushes(ev("reminder_2h", null), { ...ctx, plan: { ...ctx.plan, status: "cancelled" } }),
    ).toEqual([]);
  });
});

describe("plan terminado", () => {
  it("«¿Qué tal fue?» solo a los que fueron y respetando after_plan", () => {
    const done = { ...ctx, plan: { ...ctx.plan, status: "done" } };
    const out = planPushes(ev("plan_done", null), done, now);
    expect(users(out)).toEqual(["ana", "org"]);
    expect(out[0].message.title).toBe("¿Qué tal fue Pádel? 📸");
    const off = {
      ...done,
      prefs: [
        {
          user_id: "ana",
          invites: true,
          drops: true,
          changes: true,
          reminders: true,
          after_plan: false,
        },
      ],
    };
    expect(users(planPushes(ev("plan_done", null), off, now))).toEqual(["org"]);
    // Un plan terminado no manda otros avisos.
    expect(planPushes(ev("time_changed", "org"), done, now)).toEqual([]);
  });
});

describe("isPushEvent", () => {
  it("valida el cuerpo que manda la base de datos", () => {
    expect(isPushEvent({ type: "date_fixed", plan_id: "x", actor_id: null, payload: {} })).toBe(
      true,
    );
    expect(isPushEvent({ type: "otro", plan_id: "x", actor_id: null })).toBe(false);
    expect(isPushEvent(null)).toBe(false);
  });
});

describe("dispositivo", () => {
  const base = { standalone: false, hasPushManager: true, hasNotification: true };
  it("iPhone sin instalar pide añadir a la pantalla de inicio", () => {
    const ua = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)";
    expect(pushSupport({ ...base, userAgent: ua })).toBe("ios-needs-install");
    expect(pushSupport({ ...base, userAgent: ua, standalone: true })).toBe("supported");
    expect(
      pushSupport({
        ...base,
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X)",
        maxTouchPoints: 5,
      }),
    ).toBe("ios-needs-install");
  });
  it("Android y escritorio", () => {
    expect(pushSupport({ ...base, userAgent: "Mozilla/5.0 (Linux; Android 14)" })).toBe(
      "supported",
    );
    expect(
      pushSupport({ ...base, userAgent: "Mozilla/5.0 (X11; Linux)", hasPushManager: false }),
    ).toBe("unsupported");
  });
  it("convierte la clave VAPID", () => {
    expect([...base64UrlToBytes("AQID_-8")]).toEqual([1, 2, 3, 255, 239]);
  });
});

describe("recordatorios a tu gusto", () => {
  const ctx = {
    plan: {
      id: "p1",
      title: "Cañas",
      emoji: "🍺",
      status: "confirmed",
      starts_at: "2026-12-28T19:00:00Z",
      all_day: false,
      place: null,
    },
    participants: [
      { user_id: "a", name: "A", rsvp: "going" as const, role: "organizer" },
      { user_id: "b", name: "B", rsvp: "going" as const, role: "member" },
      { user_id: "c", name: "C", rsvp: "going" as const, role: "member" },
    ],
    prefs: [
      {
        user_id: "a",
        invites: true,
        drops: true,
        changes: true,
        reminders: true,
        reminder_when: "day_before" as const,
      },
      {
        user_id: "b",
        invites: true,
        drops: true,
        changes: true,
        reminders: true,
        reminder_when: "two_hours" as const,
      },
    ],
  };
  const who = (type: "reminder_24h" | "reminder_2h") =>
    planPushes(
      { type, plan_id: "p1", actor_id: null, payload: {} },
      ctx,
      new Date("2026-12-27T19:00:00Z"),
    )
      .map((d) => d.userId)
      .sort();
  it("el día antes: los de «día antes» y «los dos»", () => {
    expect(who("reminder_24h")).toEqual(["a", "c"]);
  });
  it("2 h antes: los de «2 h antes» y «los dos»", () => {
    expect(who("reminder_2h")).toEqual(["b", "c"]);
  });
});
