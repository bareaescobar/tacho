"use client";

import { Check, ChevronDown, Link2, Loader2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseMapsUrl } from "@/lib/maps";
import { PLACE_KIND_LABEL, PLACE_KINDS, type PlaceKind } from "@/lib/plans/place-schema";
import { addPlace, type FormState } from "@/server/place-actions";

import { Chip } from "./create/Chip";
import { PlaceSearch } from "./PlaceSearch";

function Save({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="flex-1 text-base" disabled={pending}>
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      {label}
    </Button>
  );
}

/** Añadir lugar: pegar un enlace de mapas o escribir nombre y dirección (PLAN.md §6.3). */
export function AddPlaceForm({
  planId,
  isOrganizer,
  hasOfficial,
}: {
  planId: string;
  isOrganizer: boolean;
  hasOfficial: boolean;
}) {
  const [state, action] = useActionState<FormState, FormData>(addPlace, { status: "idle" });
  const [mapsUrl, setMapsUrl] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [kind, setKind] = useState<PlaceKind>("venue");
  const [linkNote, setLinkNote] = useState<string | null>(null);

  function onLink(value: string) {
    setMapsUrl(value);
    const parsed = value.trim() ? parseMapsUrl(value) : null;
    if (!value.trim()) {
      setCoords(null);
      setLinkNote(null);
      return;
    }
    if (!parsed) {
      setLinkNote("Eso no parece un enlace.");
      return;
    }
    if (parsed.name && !name) setName(parsed.name);
    if (parsed.address && !address) setAddress(parsed.address);
    setCoords(
      parsed.lat !== null && parsed.lng !== null ? { lat: parsed.lat, lng: parsed.lng } : null,
    );
    setLinkNote(
      parsed.name || parsed.lat !== null
        ? "Enlace leído. Revisa el nombre."
        : "Enlace guardado. Escribe el nombre del sitio.",
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="planId" value={planId} />
      <input type="hidden" name="kind" value={kind} />
      {coords ? (
        <>
          <input type="hidden" name="lat" value={coords.lat} />
          <input type="hidden" name="lng" value={coords.lng} />
        </>
      ) : null}

      <PlaceSearch
        onSelect={(found) => {
          setName(found.name);
          setAddress(found.address ?? "");
          setCoords({ lat: found.lat, lng: found.lng });
          setMapsUrl("");
          setLinkNote(null);
        }}
      />

      <details className="group rounded-2xl border bg-card px-4 py-2" open={mapsUrl !== ""}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-semibold">
          <Link2 className="size-4" aria-hidden />
          ¿Lo tienes en Google Maps? Pega el enlace
          <ChevronDown
            className="ml-auto size-4 transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>
        <div className="flex flex-col gap-2 pb-2">
          <Label htmlFor="place-link" className="sr-only">
            Enlace de Google Maps o Apple Maps
          </Label>
          <Input
            id="place-link"
            name="mapsUrl"
            type="url"
            inputMode="url"
            autoComplete="off"
            placeholder="https://maps.app.goo.gl/…"
            value={mapsUrl}
            onChange={(e) => onLink(e.target.value)}
          />
          {linkNote ? (
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
              <Check className="size-4 text-going" aria-hidden />
              {linkNote}
            </p>
          ) : null}
        </div>
      </details>

      <div className="flex flex-col gap-2">
        <Label htmlFor="place-name">Nombre</Label>
        <Input
          id="place-name"
          name="name"
          required
          maxLength={120}
          placeholder="Bar La Taberna, casa de Ana…"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="place-address">
          Dirección <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id="place-address"
          name="address"
          maxLength={300}
          autoComplete="street-address"
          placeholder="Calle Betis 12, Sevilla"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
      </div>

      <fieldset className="flex min-w-0 flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold">Tipo</legend>
        <div className="flex flex-wrap gap-2">
          {PLACE_KINDS.map((k) => (
            <Chip key={k} selected={kind === k} onClick={() => setKind(k)}>
              {PLACE_KIND_LABEL[k]}
            </Chip>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="place-notes">
          Notas <span className="font-normal text-muted-foreground">(opcional)</span>
        </Label>
        <Input
          id="place-notes"
          name="notes"
          maxLength={300}
          placeholder="Entrada por la calle de atrás"
        />
      </div>

      {isOrganizer ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
          <input
            type="checkbox"
            name="makeOfficial"
            defaultChecked={!hasOfficial}
            className="size-5 accent-[var(--primary)]"
          />
          Es el lugar oficial del plan
        </label>
      ) : (
        <p className="text-sm text-muted-foreground">
          Quien organiza decidirá si es el sitio oficial.
        </p>
      )}

      {state.status === "error" ? (
        <p role="alert" className="text-sm font-medium text-destructive">
          {state.message}
        </p>
      ) : null}

      <div className="flex gap-3">
        <Button asChild variant="outline" size="lg">
          <Link href={`/plan/${planId}`}>Volver</Link>
        </Button>
        <Save label={isOrganizer ? "Guardar lugar" : "Proponer sitio"} />
      </div>
    </form>
  );
}
