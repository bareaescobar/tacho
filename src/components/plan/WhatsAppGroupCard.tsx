"use client";

import { Bell, ClipboardPaste, Loader2, MessageCircle, Pencil, Users } from "lucide-react";
import { useEffect, useState, useTransition } from "react";

import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  buildWhatsAppMessage,
  extractWhatsAppGroupUrl,
  suggestGroupName,
  whatsappLink,
  type MessagePlan,
  type WhatsAppMessageType,
} from "@/lib/whatsapp/messages";
import { setWhatsAppGroup } from "@/server/invite-actions";

const NOTICES: { type: WhatsAppMessageType; label: string }[] = [
  { type: "reminder", label: "Recordatorio" },
  { type: "placeChanged", label: "Cambio de sitio" },
  { type: "timeChanged", label: "Cambio de hora" },
  { type: "dateFixed", label: "Fecha fijada" },
];

/**
 * Grupo de WhatsApp del plan (PLAN.md §6.4 A y C): crearlo con un paso a
 * paso, vincular su enlace, abrirlo y avisar en él.
 */
export function WhatsAppGroupCard({
  planId,
  plan,
  groupUrl,
  isOrganizer,
  infoLink,
  placeChanged,
}: {
  planId: string;
  plan: MessagePlan;
  groupUrl: string | null;
  isOrganizer: boolean;
  infoLink: string;
  placeChanged: boolean;
}) {
  const [mode, setMode] = useState<"idle" | "create" | "edit">("idle");
  const [wentToWhatsApp, setWentToWhatsApp] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Al volver de WhatsApp, pedimos pegar el enlace (paso 3).
  useEffect(() => {
    if (!wentToWhatsApp) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") document.getElementById("group-link")?.focus();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [wentToWhatsApp]);

  async function paste() {
    try {
      const text = await navigator.clipboard.readText();
      setValue(extractWhatsAppGroupUrl(text) ?? text.trim());
      setError(null);
    } catch (e) {
      console.error("[group] No se pudo leer el portapapeles:", e);
      setError("No hemos podido leer el portapapeles. Pégalo a mano.");
    }
  }

  function save(input: string) {
    startTransition(async () => {
      const result = await setWhatsAppGroup(planId, input);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setError(null);
      setValue("");
      setMode("idle");
    });
  }

  if (!groupUrl && !isOrganizer) return null;

  const linkForm = (
    <form
      className="flex flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        save(value);
      }}
    >
      <Label htmlFor="group-link">Enlace del grupo</Label>
      <div className="flex gap-2">
        <Input
          id="group-link"
          inputMode="url"
          autoComplete="off"
          placeholder="https://chat.whatsapp.com/…"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error ? "group-link-error" : undefined}
        />
        <Button type="button" variant="outline" size="icon-lg" onClick={paste} aria-label="Pegar">
          <ClipboardPaste aria-hidden />
        </Button>
      </div>
      {error ? (
        <p id="group-link-error" role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || value.trim() === ""}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          Guardar grupo
        </Button>
        <Button type="button" variant="ghost" onClick={() => setMode("idle")}>
          Cancelar
        </Button>
        {groupUrl ? (
          <Button
            type="button"
            variant="ghost"
            className="text-destructive"
            disabled={pending}
            onClick={() => save("")}
          >
            Quitar grupo
          </Button>
        ) : null}
      </div>
    </form>
  );

  return (
    <section
      aria-label="Grupo de WhatsApp"
      className="flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-going/15 text-going">
          <Users className="size-5" aria-hidden />
        </span>
        <h2 className="flex-1 font-bold">Grupo de WhatsApp</h2>
        {groupUrl && isOrganizer && mode === "idle" ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              setValue(groupUrl);
              setMode("edit");
            }}
            aria-label="Cambiar enlace del grupo"
          >
            <Pencil aria-hidden />
          </Button>
        ) : null}
      </div>

      {groupUrl && mode === "idle" ? (
        <>
          <Button asChild size="lg">
            <a href={groupUrl} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden />
              Abrir grupo de WhatsApp
            </a>
          </Button>
          {isOrganizer ? (
            <div className="flex flex-col gap-2">
              <p className="flex items-center gap-1.5 text-sm font-semibold">
                <Bell className="size-4" aria-hidden />
                Avisar en el grupo
              </p>
              <div className="flex flex-wrap gap-2">
                {NOTICES.map((n) => (
                  <Button
                    key={n.type}
                    asChild
                    size="sm"
                    variant={n.type === "placeChanged" && placeChanged ? "default" : "outline"}
                  >
                    <a
                      href={whatsappLink(buildWhatsAppMessage(n.type, plan, { link: infoLink }))}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {n.label}
                    </a>
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {!groupUrl && mode === "idle" ? (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button type="button" size="lg" onClick={() => setMode("create")}>
            <MessageCircle aria-hidden />
            Crear grupo de WhatsApp
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={() => setMode("edit")}>
            Ya tengo grupo
          </Button>
        </div>
      ) : null}

      {mode === "create" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted-foreground">Nombre sugerido</span>
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate rounded-xl bg-secondary px-3 py-2 font-semibold">
                {suggestGroupName(plan)}
              </span>
              <CopyButton
                variant="outline"
                size="sm"
                text={suggestGroupName(plan)}
                label="Copiar"
                aria-label="Copiar nombre del grupo"
              />
            </div>
          </div>
          <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
            <li>En WhatsApp, crea un grupo nuevo con ese nombre.</li>
            <li>
              Entra en <strong>Info del grupo → Invitar mediante enlace → Copiar enlace</strong>.
            </li>
            <li>Vuelve aquí y pega el enlace.</li>
          </ol>
          <Button asChild variant="outline" size="lg">
            <a
              href="https://wa.me/"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setWentToWhatsApp(true)}
            >
              <MessageCircle aria-hidden />
              Abrir WhatsApp
            </a>
          </Button>
          {linkForm}
        </div>
      ) : null}

      {mode === "edit" ? linkForm : null}
    </section>
  );
}
