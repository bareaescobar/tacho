"use client";

import { FlaskConical } from "lucide-react";
import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import { CopyButton } from "@/components/CopyButton";
import { TachoFace } from "@/components/tacho/Tacho";
import { useSaleroLevel } from "@/components/tacho/VoiceProvider";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { voice } from "@/content/voice/es";
import { pickLine } from "@/lib/voice/pick";
import { isAllowedInTestMode, parseWhatsAppLink, type WaTarget } from "@/lib/whatsapp/test-mode";

export type WaTestSettings = { on: boolean; phones: string[] };

const WaTestContext = createContext<WaTestSettings>({ on: false, phones: [] });

/** ¿Estoy en modo pruebas de WhatsApp? (p. ej. para no ofrecer «Compartir»). */
export function useWaTest(): WaTestSettings {
  return useContext(WaTestContext);
}

/** Aviso discreto arriba mientras el modo pruebas está activo. */
export function WaTestBanner() {
  const { on } = useWaTest();
  if (!on) return null;
  return (
    <Link
      href="/perfil#pruebas"
      data-testid="wa-test-banner"
      className="mt-2 inline-flex min-h-8 items-center gap-1.5 rounded-full border border-primary/40 bg-card px-3 text-xs font-semibold text-primary"
    >
      <FlaskConical className="size-3.5" aria-hidden />
      WhatsApp en modo pruebas
    </Link>
  );
}

/**
 * Modo pruebas: intercepta los enlaces de WhatsApp de toda la app. Si el número
 * no está permitido (o es «elegir chat»), enseña el mensaje en vez de abrirlo.
 */
export function WaTestGuard({
  settings,
  children,
}: {
  settings: WaTestSettings;
  children: ReactNode;
}) {
  const level = useSaleroLevel();
  const [blocked, setBlocked] = useState<(WaTarget & { line: string; href: string }) | null>(null);

  useEffect(() => {
    if (!settings.on) return;
    function onClick(event: MouseEvent) {
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      if (anchor.hasAttribute("data-wa-test-pass")) return;
      const target = parseWhatsAppLink(anchor.href);
      if (!target || isAllowedInTestMode(target, settings.phones)) return;
      event.preventDefault();
      event.stopPropagation();
      setBlocked({ ...target, href: anchor.href, line: pickLine(voice.waTestBlocked, level) });
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [settings, level]);

  return (
    <WaTestContext.Provider value={settings}>
      {children}
      <AlertDialog open={blocked !== null} onOpenChange={(open) => !open && setBlocked(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <TachoFace size="xs" decorative className="size-9" />
              Mensaje no enviado
            </AlertDialogTitle>
            <AlertDialogDescription>{blocked?.line}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex flex-col gap-2 text-sm">
            <p className="text-muted-foreground">
              Para:{" "}
              <span className="font-semibold text-foreground">
                {blocked?.phone ? `+${blocked.phone}` : "elegir chat"}
              </span>
            </p>
            <p
              data-testid="wa-test-message"
              className="max-h-60 overflow-y-auto rounded-2xl border bg-secondary/50 p-3 whitespace-pre-wrap"
            >
              {blocked?.text || "(sin texto)"}
            </p>
            {blocked && !blocked.phone ? (
              <p className="text-xs text-muted-foreground">
                Este enlace abre WhatsApp para que elijas tú el chat o el grupo. Tacho no envía nada
                por su cuenta: el mensaje lo mandas tú desde tu WhatsApp.
              </p>
            ) : null}
          </div>
          <AlertDialogFooter>
            <CopyButton text={blocked?.text ?? ""} label="Copiar mensaje" variant="outline" />
            {blocked && !blocked.phone ? (
              <Button asChild variant="outline">
                <a
                  href={blocked.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-wa-test-pass=""
                  onClick={() => setBlocked(null)}
                >
                  Abrir y elijo yo el chat
                </a>
              </Button>
            ) : null}
            <AlertDialogCancel>Cerrar</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </WaTestContext.Provider>
  );
}
