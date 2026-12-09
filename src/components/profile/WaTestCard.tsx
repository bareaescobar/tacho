"use client";

import { Loader2, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { useTachoToast } from "@/components/feedback/useTachoToast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setWaTest } from "@/server/contact-actions";

/** Modo pruebas: WhatsApp solo se abre con los números que pongas aquí. */
export function WaTestCard({
  defaults,
  myPhone,
}: {
  defaults: { on: boolean; phones: string[] };
  myPhone: string | null;
}) {
  const router = useRouter();
  const toast = useTachoToast();
  const [pending, startTransition] = useTransition();
  const [on, setOn] = useState(defaults.on);
  const [phones, setPhones] = useState<string[]>(() =>
    defaults.phones.length ? defaults.phones : [myPhone ?? ""],
  );

  function save() {
    startTransition(async () => {
      const r = await setWaTest(on, phones);
      if (!r.ok) return toast.error(r.message);
      toast("savedToast");
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <label className="flex min-h-11 cursor-pointer items-center gap-3">
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => setOn(e.target.checked)}
          className="size-5 accent-primary"
        />
        <span className="font-semibold">Activar modo pruebas</span>
      </label>
      <fieldset className="flex flex-col gap-2" disabled={!on}>
        <legend className="mb-1 text-sm text-muted-foreground">
          Solo se abrirá WhatsApp con estos números. Con cualquier otro, o al elegir chat, verás el
          mensaje sin enviarlo.
        </legend>
        {phones.map((phone, i) => (
          <div key={i} className="flex items-center gap-2">
            <Label htmlFor={`wa-test-${i}`} className="sr-only">
              Número permitido {i + 1}
            </Label>
            <Input
              id={`wa-test-${i}`}
              type="tel"
              inputMode="tel"
              value={phone}
              placeholder="+34 600 11 22 33"
              onChange={(e) =>
                setPhones((all) => all.map((p, j) => (j === i ? e.target.value : p)))
              }
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Quitar número ${i + 1}`}
              onClick={() => setPhones((all) => all.filter((_, j) => j !== i))}
            >
              <X aria-hidden />
            </Button>
          </div>
        ))}
        {phones.length < 5 ? (
          <Button
            type="button"
            variant="ghost"
            className="self-start"
            onClick={() => setPhones((all) => [...all, ""])}
          >
            <Plus aria-hidden />
            Añadir número
          </Button>
        ) : null}
      </fieldset>
      <Button type="button" onClick={save} disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
        Guardar
      </Button>
    </div>
  );
}
