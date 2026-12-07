"use client";

import { Loader2 } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { linkGoogle, upgradeGuestWithEmail, type MagicLinkState } from "@/server/auth-actions";

import { GoogleIcon } from "./GoogleIcon";

function Submit({ children, variant }: { children: React.ReactNode; variant?: "outline" }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={variant} className="w-full" disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
      {children}
    </Button>
  );
}

/** Invitado → cuenta completa, sin perder sus planes (mismo usuario). */
export function GuestUpgrade({ sentLine }: { sentLine: string }) {
  const [state, action] = useActionState<MagicLinkState, FormData>(upgradeGuestWithEmail, {
    status: "idle",
  });

  if (state.status === "sent") {
    return (
      <p role="status" className="text-sm font-medium">
        {sentLine} <span className="text-muted-foreground">({state.email})</span>
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <form action={linkGoogle}>
        <Submit variant="outline">
          <GoogleIcon className="size-4" />
          Continuar con Google
        </Submit>
      </form>
      <form action={action} className="flex flex-col gap-2" noValidate>
        <Label htmlFor="upgrade-email">O con tu correo</Label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            id="upgrade-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            aria-invalid={state.status === "error" || undefined}
          />
          <div className="sm:w-48">
            <Submit>Crear cuenta</Submit>
          </div>
        </div>
        {state.status === "error" ? (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        ) : null}
      </form>
    </div>
  );
}
