"use client";

import { Loader2, Mail } from "lucide-react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requestMagicLink, signInWithGoogle, type MagicLinkState } from "@/server/auth-actions";

import { GoogleIcon } from "./GoogleIcon";

function SubmitButton({ children, variant }: { children: React.ReactNode; variant?: "outline" }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      size="lg"
      variant={variant}
      className="w-full text-base"
      disabled={pending}
    >
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      {children}
    </Button>
  );
}

export function LoginForm({ next, sentLine }: { next: string; sentLine: string }) {
  const [state, action] = useActionState<MagicLinkState, FormData>(requestMagicLink, {
    status: "idle",
  });

  if (state.status === "sent") {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-3 rounded-3xl border bg-card p-5 text-center"
      >
        <Mail className="size-8 text-primary" aria-hidden />
        <p className="text-base font-medium text-balance">{sentLine}</p>
        <p className="text-sm text-muted-foreground">
          Enviado a <strong className="text-foreground">{state.email}</strong>
        </p>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <SubmitButton variant="outline">
          <GoogleIcon className="size-5" />
          Entrar con Google
        </SubmitButton>
      </form>

      <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
        <span className="h-px flex-1 bg-border" />o con tu correo
        <span className="h-px flex-1 bg-border" />
      </div>

      <form action={action} className="flex flex-col gap-3" noValidate>
        <input type="hidden" name="next" value={next} />
        <div className="flex flex-col gap-2 text-left">
          <Label htmlFor="email">Correo electrónico</Label>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="tu@correo.com"
            required
            aria-invalid={state.status === "error" || undefined}
            aria-describedby={state.status === "error" ? "email-error" : undefined}
          />
          {state.status === "error" ? (
            <p id="email-error" role="alert" className="text-sm text-destructive">
              {state.message}
            </p>
          ) : null}
        </div>
        <SubmitButton>Enviarme un enlace</SubmitButton>
      </form>
    </div>
  );
}
