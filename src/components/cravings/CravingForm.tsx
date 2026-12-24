"use client";

import { useActionState, useState } from "react";

import { FriendChips } from "@/components/crews/FriendChips";
import { Chip } from "@/components/plan/create/Chip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CRAVING_SUGGESTIONS } from "@/lib/cravings";
import type { PickableFriend } from "@/lib/people/contacts";
import { createCraving, type CravingFormState } from "@/server/craving-actions";

type CrewOption = { id: string; name: string; emoji: string | null };

/** Lanzar un "Me apetece…" a una cuadrilla, a gente suelta o a ambas. */
export function CravingForm({
  crews,
  friends = [],
  timeOptions,
  initialCrewId,
}: {
  crews: CrewOption[];
  friends?: PickableFriend[];
  timeOptions: string[];
  initialCrewId?: string;
}) {
  const [state, action, pending] = useActionState<CravingFormState, FormData>(createCraving, {
    status: "idle",
  });
  const [crewId, setCrewId] = useState(
    crews.find((c) => c.id === initialCrewId)?.id ?? "",
  );
  const [picked, setPicked] = useState<string[]>([]);
  const chosen = friends.filter((f) => picked.includes(f.key));
  const [emoji, setEmoji] = useState<string>(CRAVING_SUGGESTIONS[0].emoji);
  const [what, setWhat] = useState<string>(CRAVING_SUGGESTIONS[0].what);
  const [time, setTime] = useState(timeOptions[0] ?? "");

  return (
    <form action={action} className="flex flex-col gap-5">
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-sm font-semibold">Para quién</legend>
        {crews.length ? (
          <div className="flex flex-wrap gap-2">
            {crews.map((c) => (
              <Chip
                key={c.id}
                selected={crewId === c.id}
                onClick={() => setCrewId(crewId === c.id ? "" : c.id)}
              >
                <span aria-hidden>{c.emoji || "🫂"}</span>
                {c.name}
              </Chip>
            ))}
          </div>
        ) : null}
        <FriendChips
          friends={friends}
          selected={picked}
          label={crews.length ? "Y gente suelta" : "Tus amigos"}
          onToggle={(f) =>
            setPicked((p) => (p.includes(f.key) ? p.filter((k) => k !== f.key) : [...p, f.key]))
          }
        />
        <p className="text-xs text-muted-foreground">
          También puedes mandar el enlace por WhatsApp a quien quieras: con abrirlo, ya puede
          apuntarse.
        </p>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="craving-what">Me apetece…</Label>
        <div className="flex flex-wrap gap-2">
          {CRAVING_SUGGESTIONS.map((s) => (
            <Chip
              key={s.what}
              selected={what === s.what}
              onClick={() => {
                setWhat(s.what);
                setEmoji(s.emoji);
              }}
            >
              <span aria-hidden>{s.emoji}</span>
              {s.what}
            </Chip>
          ))}
        </div>
        <Input
          id="craving-what"
          name="what"
          value={what}
          maxLength={60}
          required
          onChange={(e) => {
            setWhat(e.target.value);
            if (!CRAVING_SUGGESTIONS.some((s) => s.what === e.target.value)) setEmoji("✨");
          }}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">Sobre las</legend>
        <div className="flex flex-wrap gap-2">
          {timeOptions.map((t, i) => (
            <Chip key={t} selected={time === t} onClick={() => setTime(t)}>
              {i === 0 ? `Ya (${t})` : t}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="craving-where">Por dónde (opcional)</Label>
        <Input id="craving-where" name="where" maxLength={60} placeholder="el centro, Triana…" />
      </div>

      <input type="hidden" name="emoji" value={emoji} />
      <input type="hidden" name="crew" value={crewId} />
      {chosen.map((f) =>
        f.userId ? (
          <input key={f.key} type="hidden" name="user" value={f.userId} />
        ) : f.contactId ? (
          <input key={f.key} type="hidden" name="contact" value={f.contactId} />
        ) : null,
      )}
      <input type="hidden" name="time" value={time} />
      {state.status === "error" ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      ) : null}
      <Button type="submit" size="lg" disabled={pending || !time}>
        {pending ? "Lanzando…" : "Lanzar"}
      </Button>
    </form>
  );
}
