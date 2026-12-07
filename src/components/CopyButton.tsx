"use client";

import { Check, Copy } from "lucide-react";
import { useState, type ComponentProps } from "react";

import { Button } from "@/components/ui/button";

/** Copia texto al portapapeles y avisa con "Copiado". */
export function CopyButton({
  text,
  label,
  copiedLabel = "Copiado",
  ...props
}: { text: string; label: string; copiedLabel?: string } & Omit<
  ComponentProps<typeof Button>,
  "onClick"
>) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setState("copied");
    } catch (error) {
      console.error("[copy] No se pudo copiar:", error);
      setState("error");
    }
    setTimeout(() => setState("idle"), 2000);
  }

  return (
    <Button type="button" onClick={copy} {...props}>
      {state === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
      <span aria-live="polite">
        {state === "copied" ? copiedLabel : state === "error" ? "No se pudo copiar" : label}
      </span>
    </Button>
  );
}
