"use client";

import { Bell, X } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { pushSupport } from "@/lib/push/device";

const DISMISS_KEY = "tacho:push-nudge-dismissed";
const noop = () => () => {};

function shouldShow(): boolean {
  try {
    if (localStorage.getItem(DISMISS_KEY)) return false;
    const support = pushSupport({
      userAgent: navigator.userAgent,
      maxTouchPoints: navigator.maxTouchPoints,
      standalone: window.matchMedia("(display-mode: standalone)").matches,
      hasPushManager: "PushManager" in window && "serviceWorker" in navigator,
      hasNotification: "Notification" in window,
    });
    if (support === "unsupported") return false;
    return support === "ios-needs-install" || Notification.permission === "default";
  } catch {
    return false;
  }
}

/** Aviso discreto en Inicio para activar las notificaciones. */
export function PushNudge({ line }: { line: string }) {
  const visible = useSyncExternalStore(noop, shouldShow, () => false);
  const [dismissed, setDismissed] = useState(false);
  if (!visible || dismissed) return null;

  return (
    <aside
      aria-label="Activar avisos"
      className="flex items-center gap-3 rounded-2xl border bg-card p-3 text-card-foreground"
    >
      <Bell className="size-5 shrink-0 text-primary" aria-hidden />
      <p className="flex-1 text-sm">{line}</p>
      <Button asChild size="sm">
        <Link href="/perfil#avisos">Activar</Link>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Ahora no"
        onClick={() => {
          localStorage.setItem(DISMISS_KEY, "1");
          setDismissed(true);
        }}
      >
        <X aria-hidden />
      </Button>
    </aside>
  );
}
