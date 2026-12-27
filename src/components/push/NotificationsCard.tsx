"use client";

import { Bell, BellOff, Loader2, Share, SquarePlus } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { base64UrlToBytes, pushSupport, type PushSupport } from "@/lib/push/device";
import {
  deletePushSubscription,
  saveNotificationPrefs,
  savePushSubscription,
  type NotificationPrefs,
} from "@/server/push-actions";

type PrefKey = Exclude<keyof NotificationPrefs, "reminder_when">;

const REMINDER_WHEN = [
  { value: "day_before", label: "El día antes" },
  { value: "two_hours", label: "2 h antes" },
  { value: "both", label: "Los dos" },
] as const;

const PREF_LABELS: { key: PrefKey; label: string; hint: string }[] = [
  { key: "invites", label: "Invitaciones", hint: "Cuando te añaden a un plan" },
  { key: "drops", label: "Caídas", hint: "Si alguien se cae de un plan al que vas" },
  { key: "changes", label: "Cambios", hint: "Cambio de sitio u hora y fecha fijada" },
  { key: "reminders", label: "Recordatorios", hint: "Antes de cada plan al que vas" },
  { key: "after_plan", label: "Después del plan", hint: "«¿Qué tal fue?» y las fotos" },
];

const noop = () => () => {};

function detect(): PushSupport | "unknown" {
  return pushSupport({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone:
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true,
    hasPushManager: "PushManager" in window && "serviceWorker" in navigator,
    hasNotification: "Notification" in window,
  });
}

async function currentSubscription(): Promise<PushSubscription | null> {
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager.getSubscription()) ?? null;
}

/** Activar avisos en este dispositivo y elegir cuáles (PLAN.md §6.14). */
export function NotificationsCard({ prefs: initialPrefs }: { prefs: NotificationPrefs }) {
  const support = useSyncExternalStore(noop, detect, () => "unknown" as const);
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [denied, setDenied] = useState(false);
  const [prefs, setPrefs] = useState(initialPrefs);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const vapid = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

  useEffect(() => {
    if (support !== "supported") return;
    let alive = true;
    currentSubscription()
      .then((sub) => {
        if (!alive) return;
        setEnabled(!!sub && Notification.permission === "granted");
        setDenied(Notification.permission === "denied");
      })
      .catch((e) => {
        console.error("[push] No se pudo leer la suscripción:", e);
        if (alive) setEnabled(false);
      });
    return () => {
      alive = false;
    };
  }, [support]);

  function enable() {
    setError(null);
    startTransition(async () => {
      try {
        if (!vapid) throw new Error("Falta NEXT_PUBLIC_VAPID_PUBLIC_KEY");
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setDenied(permission === "denied");
          return;
        }
        const reg = await navigator.serviceWorker.ready;
        const sub =
          (await reg.pushManager.getSubscription()) ??
          (await reg.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: base64UrlToBytes(vapid),
          }));
        const result = await savePushSubscription(sub.toJSON(), navigator.userAgent);
        if (!result.ok) {
          setError(result.message);
          return;
        }
        setEnabled(true);
      } catch (e) {
        console.error("[push] No se pudo activar:", e);
        setError("Ojú, no hemos podido activar los avisos. ¿Lo intentamos otra vez?");
      }
    });
  }

  function disable() {
    setError(null);
    startTransition(async () => {
      try {
        const sub = await currentSubscription();
        if (sub) {
          await deletePushSubscription(sub.endpoint);
          await sub.unsubscribe();
        }
        setEnabled(false);
      } catch (e) {
        console.error("[push] No se pudo desactivar:", e);
        setError("No hemos podido desactivar los avisos.");
      }
    });
  }

  function save(next: NotificationPrefs) {
    setPrefs(next);
    startTransition(async () => {
      const result = await saveNotificationPrefs(next);
      if (!result.ok) {
        setPrefs(prefs);
        setError(result.message);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {support === "ios-needs-install" ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-secondary/60 p-4 text-sm">
          <p className="font-semibold">En iPhone, los avisos funcionan con la app instalada:</p>
          <ol className="flex list-decimal flex-col gap-2 pl-5">
            <li>
              Toca <Share className="inline size-4 align-text-bottom" aria-label="Compartir" /> en
              Safari.
            </li>
            <li>
              Elige{" "}
              <strong>
                <SquarePlus className="inline size-4 align-text-bottom" aria-hidden /> Añadir a
                pantalla de inicio
              </strong>
              .
            </li>
            <li>Abre Tacho desde el icono y vuelve aquí para activar los avisos.</li>
          </ol>
        </div>
      ) : null}

      {support === "unsupported" ? (
        <p className="text-sm text-muted-foreground">
          Este navegador no permite avisos. Prueba con Chrome, Edge, Firefox o Safari actualizados.
        </p>
      ) : null}

      {support === "supported" ? (
        enabled === null ? (
          <Loader2 className="size-5 animate-spin text-muted-foreground" aria-label="Comprobando" />
        ) : enabled ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="flex flex-1 items-center gap-2 font-semibold text-going">
              <Bell className="size-5" aria-hidden />
              Avisos activados en este dispositivo
            </p>
            <Button type="button" variant="ghost" size="sm" onClick={disable} disabled={pending}>
              <BellOff aria-hidden />
              Desactivar
            </Button>
          </div>
        ) : denied ? (
          <p className="text-sm">
            Has bloqueado los avisos para Tacho. Actívalos en los ajustes del navegador (el candado
            junto a la dirección) y vuelve aquí.
          </p>
        ) : (
          <Button type="button" size="lg" onClick={enable} disabled={pending} className="w-fit">
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Bell aria-hidden />}
            Activar avisos
          </Button>
        )
      ) : null}

      <fieldset className="flex min-w-0 flex-col gap-1">
        <legend className="mb-2 text-sm font-semibold">Qué quieres que te avisemos</legend>
        {PREF_LABELS.map((p) => (
          <label
            key={p.key}
            className="flex cursor-pointer items-center gap-3 rounded-xl px-1 py-2 hover:bg-secondary/40"
          >
            <input
              type="checkbox"
              role="switch"
              checked={prefs[p.key]}
              onChange={() => save({ ...prefs, [p.key]: !prefs[p.key] })}
              className="size-5 shrink-0 accent-primary"
            />
            <span className="flex flex-col">
              <span className="font-medium">{p.label}</span>
              <span className="text-xs text-muted-foreground">{p.hint}</span>
            </span>
          </label>
        ))}
        {prefs.reminders ? (
          <div className="flex flex-col gap-1.5 pl-9">
            <span className="text-xs font-medium text-muted-foreground" aria-hidden>
              ¿Cuándo te recuerdo?
            </span>
            <Segmented
              label="¿Cuándo te recuerdo?"
              value={prefs.reminder_when}
              options={REMINDER_WHEN}
              onChange={(v) => save({ ...prefs, reminder_when: v })}
            />
          </div>
        ) : null}
      </fieldset>

      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
