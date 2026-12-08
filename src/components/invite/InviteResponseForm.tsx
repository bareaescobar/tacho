"use client";

import { Check, CircleHelp, Clock, Loader2, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RSVP_ACTION_LABEL, RSVP_NOTE_MAX_LENGTH, type RsvpAnswer } from "@/lib/plans/rsvp-ui";
import { cn } from "@/lib/utils";
import { respondToInvite, type InviteResponseState } from "@/server/invite-actions";

const OPTIONS: { value: RsvpAnswer; icon: LucideIcon; className: string }[] = [
  { value: "going", icon: Check, className: "bg-going text-going-foreground hover:bg-going/90" },
  {
    value: "partial",
    icon: Clock,
    className: "bg-going/80 text-going-foreground hover:bg-going/70",
  },
  {
    value: "maybe",
    icon: CircleHelp,
    className: "bg-maybe text-maybe-foreground hover:bg-maybe/90",
  },
  {
    value: "not_going",
    icon: X,
    className: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
  },
];

export type PendingPerson = { id: string; name: string };

function AnswerButtons() {
  const { pending, data } = useFormStatus();
  const chosen = data?.get("rsvp");
  return (
    <div className="grid grid-cols-2 gap-2">
      {OPTIONS.map(({ value, icon: Icon, className }) => (
        <Button
          key={value}
          type="submit"
          name="rsvp"
          value={value}
          size="lg"
          disabled={pending}
          className={cn("h-14 text-base", className)}
        >
          {pending && chosen === value ? (
            <Loader2 className="animate-spin" aria-hidden />
          ) : (
            <Icon aria-hidden />
          )}
          {RSVP_ACTION_LABEL[value]}
        </Button>
      ))}
    </div>
  );
}

/**
 * "¿Vas?" desde un enlace (PLAN.md §6.5). Con el enlace general primero
 * pregunta "¿Quién eres?"; con el personal ya sabemos quién es.
 */
export function InviteResponseForm({
  token,
  kind,
  inviteeName,
  pendingPeople,
  loginHref,
}: {
  token: string;
  kind: "personal" | "share";
  inviteeName: string | null;
  pendingPeople: PendingPerson[];
  loginHref: string;
}) {
  const [state, action] = useActionState<InviteResponseState, FormData>(respondToInvite, {
    status: "idle",
  });
  const [who, setWho] = useState<string>(
    kind === "share" ? (pendingPeople.length === 0 ? "new" : "") : "",
  );
  const needsWho = kind === "share" && who === "";

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="who" value={who} />

      {kind === "share" ? (
        <fieldset className="flex min-w-0 flex-col gap-2">
          <legend className="mb-2 text-base font-bold">¿Quién eres?</legend>
          <div className="flex flex-wrap gap-2">
            {pendingPeople.map((p) => (
              <Button
                key={p.id}
                type="button"
                variant={who === p.id ? "default" : "outline"}
                aria-pressed={who === p.id}
                onClick={() => setWho(p.id)}
              >
                {p.name}
              </Button>
            ))}
            <Button
              type="button"
              variant={who === "new" ? "default" : "outline"}
              aria-pressed={who === "new"}
              onClick={() => setWho("new")}
            >
              Soy nuevo
            </Button>
          </div>
          {who === "new" ? (
            <div className="mt-2 flex flex-col gap-2">
              <Label htmlFor="invite-name">Tu nombre</Label>
              <Input
                id="invite-name"
                name="name"
                autoComplete="given-name"
                maxLength={40}
                required
                placeholder="Como te llaman tus amigos"
              />
            </div>
          ) : null}
        </fieldset>
      ) : inviteeName ? (
        <p className="text-base">
          Hola, <strong>{inviteeName}</strong>. ¿Vas?
        </p>
      ) : null}

      {needsWho ? (
        <p className="text-sm text-muted-foreground">Elige tu nombre para responder.</p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="invite-note">Nota (opcional)</Label>
            <Input
              id="invite-note"
              name="note"
              maxLength={RSVP_NOTE_MAX_LENGTH}
              placeholder="Llego a las 10, llevo la pala…"
            />
          </div>
          <AnswerButtons />
        </>
      )}

      {state.status === "error" ? (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-2xl border border-destructive/40 bg-card px-4 py-3 text-sm font-medium text-destructive"
        >
          <p>{state.message}</p>
          {state.needsLogin ? (
            <Button asChild variant="outline" className="w-fit">
              <Link href={loginHref}>Entrar con mi email</Link>
            </Button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
