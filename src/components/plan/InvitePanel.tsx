"use client";

import { useWaTest } from "@/components/feedback/WaTestGuard";
import { Link2, MessageCircle, Phone, Share2 } from "lucide-react";
import { useState, useSyncExternalStore } from "react";

import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RSVP_PERSON_LABEL, type Rsvp } from "@/lib/plans/status";
import { buildWhatsAppMessage, whatsappLink, type MessagePlan } from "@/lib/whatsapp/messages";

export type InvitePerson = {
  id: string;
  name: string;
  phone: string | null;
  link: string;
  rsvp: Rsvp;
  claimed: boolean;
};

const noop = () => () => {};

/**
 * Panel "Invitar" (PLAN.md §6.4 B): mensaje editable para cualquier chat
 * o grupo y un enlace personal para cada invitado.
 */
export function InvitePanel({
  plan,
  shareLink,
  people,
  hint,
}: {
  plan: MessagePlan;
  shareLink: string;
  people: InvitePerson[];
  hint: string;
}) {
  const [message, setMessage] = useState(() =>
    buildWhatsAppMessage("invite", plan, { link: shareLink }),
  );
  const waTest = useWaTest();
  const canShare =
    useSyncExternalStore(
      noop,
      () => typeof navigator.share === "function",
      () => false,
    ) && !waTest.on;

  async function share() {
    try {
      await navigator.share({ text: message });
    } catch (error) {
      if ((error as Error).name !== "AbortError") console.error("[invite] share:", error);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-sm text-muted-foreground">{hint}</p>

      <div className="flex flex-col gap-2">
        <Label htmlFor="invite-message">Mensaje para el grupo o cualquier chat</Label>
        <Textarea
          id="invite-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1500}
        />
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-3">
          <Button asChild size="lg">
            <a href={whatsappLink(message)} target="_blank" rel="noopener noreferrer">
              <MessageCircle aria-hidden />
              Enviar por WhatsApp
            </a>
          </Button>
          {canShare ? (
            <Button type="button" variant="outline" size="lg" onClick={share}>
              <Share2 aria-hidden />
              Compartir…
            </Button>
          ) : null}
          <CopyButton variant="outline" size="lg" text={message} label="Copiar mensaje" />
        </div>
      </div>

      {people.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-bold">Enlace personal de cada uno</h3>
          <ul className="flex flex-col divide-y rounded-2xl border">
            {people.map((p) => {
              const personal = buildWhatsAppMessage("invite", plan, {
                link: p.link,
                name: p.name,
              });
              return (
                <li key={p.id} className="flex flex-wrap items-center gap-2 p-3">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-semibold">{p.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {RSVP_PERSON_LABEL[p.rsvp]}
                      {p.phone ? " · con teléfono" : ""}
                    </span>
                  </div>
                  <Button asChild variant={p.phone ? "default" : "outline"} size="sm">
                    <a
                      href={whatsappLink(personal, p.phone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Enviar invitación a ${p.name} por WhatsApp`}
                    >
                      {p.phone ? <Phone aria-hidden /> : <MessageCircle aria-hidden />}
                      WhatsApp
                    </a>
                  </Button>
                  <CopyButton
                    variant="ghost"
                    size="sm"
                    text={p.link}
                    label="Enlace"
                    copiedLabel="Copiado"
                    aria-label={`Copiar enlace de ${p.name}`}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <Link2 className="mt-0.5 size-4 shrink-0" aria-hidden />
        Con el enlace del mensaje, cualquiera puede apuntarse eligiendo su nombre. El enlace
        personal ya sabe quién es cada uno.
      </p>
    </div>
  );
}
