"use client";

import { MessageCircle } from "lucide-react";

import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import { crewInviteMessage, whatsappLink } from "@/lib/whatsapp/messages";

/** Enlace para unirse a la cuadrilla: copiar o mandar por WhatsApp. */
export function CrewInvite({
  crew,
  link,
}: {
  crew: { name: string; emoji: string | null };
  link: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-xl bg-secondary/60 px-3 py-2 font-mono text-sm break-all">{link}</p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2 sm:grid-cols-2">
        <Button asChild size="lg">
          <a
            href={whatsappLink(crewInviteMessage(crew, link))}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle aria-hidden />
            Invitar por WhatsApp
          </a>
        </Button>
        <CopyButton text={link} label="Copiar enlace" variant="outline" size="lg" />
      </div>
    </div>
  );
}
