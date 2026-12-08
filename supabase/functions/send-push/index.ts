// Edge Function `send-push` (PLAN.md §6.14).
// La llaman los disparadores de la base de datos con pg_net (y pg_cron para
// los recordatorios). Decide a quién avisar con `src/lib/push` y envía con
// Web Push (VAPID). Se despliega empaquetada: `pnpm push:deploy`.
//
// Secretos de la función: PUSH_DISPATCH_SECRET, VAPID_PUBLIC_KEY,
// VAPID_PRIVATE_KEY y VAPID_SUBJECT. SUPABASE_URL y SUPABASE_ANON_KEY los
// pone Supabase.

import webpush from "web-push";

import { isPushEvent, planPushes, type PushContext } from "@/lib/push";

type Sub = { user_id: string; endpoint: string; p256dh: string; auth: string };
type DispatchContext = PushContext & { subscriptions: Sub[] };

declare const Deno: {
  env: { get(name: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Falta la variable ${name}`);
  return value;
};

/** Comparación en tiempo constante. */
function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function rpc<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const res = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: env("SUPABASE_ANON_KEY"),
      Authorization: `Bearer ${env("SUPABASE_ANON_KEY")}`,
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${name}: HTTP ${res.status} ${await res.text()}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = env("PUSH_DISPATCH_SECRET");
  if (!sameSecret(req.headers.get("x-tacho-push-secret") ?? "", secret)) {
    return new Response("Forbidden", { status: 403 });
  }

  let event: unknown;
  try {
    event = await req.json();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (!isPushEvent(event)) return new Response("Bad request", { status: 400 });

  try {
    const ctx = await rpc<DispatchContext | null>("push_dispatch_context", {
      p_secret: secret,
      p_plan_id: event.plan_id,
    });
    if (!ctx) return Response.json({ sent: 0 });

    const deliveries = planPushes({ ...event, payload: event.payload ?? {} }, ctx);
    webpush.setVapidDetails(
      env("VAPID_SUBJECT"),
      env("VAPID_PUBLIC_KEY"),
      env("VAPID_PRIVATE_KEY"),
    );

    const dead: string[] = [];
    let sent = 0;
    await Promise.all(
      deliveries.flatMap((d) =>
        ctx.subscriptions
          .filter((s) => s.user_id === d.userId)
          .map(async (s) => {
            try {
              await webpush.sendNotification(
                { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
                JSON.stringify(d.message),
                { TTL: 60 * 60 * 12, urgency: d.message.urgent ? "high" : "normal" },
              );
              sent++;
            } catch (error) {
              const status = (error as { statusCode?: number }).statusCode;
              if (status === 404 || status === 410) dead.push(s.endpoint);
              else console.error("[send-push] Envío fallido:", status, (error as Error).message);
            }
          }),
      ),
    );
    if (dead.length > 0) {
      await rpc("push_forget_endpoints", { p_secret: secret, p_endpoints: dead });
    }
    console.log(
      `[send-push] ${event.type} ${event.plan_id}: ${sent} enviados, ${dead.length} caducados`,
    );
    return Response.json({ sent, dead: dead.length });
  } catch (error) {
    console.error("[send-push]", error);
    return new Response("Error", { status: 500 });
  }
});
