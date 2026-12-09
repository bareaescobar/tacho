"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { ActionBar } from "@/components/layout/ActionBar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveContact, type ContactFormState } from "@/server/contact-actions";

function Save({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="flex-1 text-base" disabled={pending}>
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      {label}
    </Button>
  );
}

/** Nombre y WhatsApp de un amigo (con o sin cuenta). */
export function ContactForm({
  contactId,
  userId,
  defaults,
  submitLabel = "Guardar",
}: {
  contactId: string | null;
  userId: string | null;
  defaults: { name: string; phone: string };
  submitLabel?: string;
}) {
  const [state, action] = useActionState<ContactFormState, FormData>(saveContact, {
    status: "idle",
  });
  const error = state.status === "error" ? state : null;

  return (
    <form
      action={action}
      className="flex flex-col gap-4 rounded-3xl border bg-card p-4 text-card-foreground shadow-sm md:p-6"
      noValidate
    >
      <input type="hidden" name="contactId" value={contactId ?? ""} />
      <input type="hidden" name="userId" value={userId ?? ""} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="contact-name">Nombre</Label>
        <Input
          id="contact-name"
          name="name"
          defaultValue={defaults.name}
          maxLength={40}
          autoComplete="off"
          required
          aria-invalid={error?.field === "name" || undefined}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="contact-phone">
          WhatsApp <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id="contact-phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          defaultValue={defaults.phone}
          placeholder="+34 600 11 22 33"
          aria-invalid={error?.field === "phone" || undefined}
          aria-describedby="contact-phone-help"
        />
        <p id="contact-phone-help" className="text-xs text-muted-foreground">
          Solo lo ves tú. Sirve para mandarle su invitación directa por WhatsApp.
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error.message}
        </p>
      ) : null}
      <ActionBar>
        <Save label={submitLabel} />
      </ActionBar>
    </form>
  );
}
