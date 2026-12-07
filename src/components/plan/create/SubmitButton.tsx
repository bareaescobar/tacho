"use client";

import { Loader2 } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";

export function CreateSubmit({ disabled }: { disabled?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full text-base" disabled={disabled || pending}>
      {pending ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
      Crear plan
    </Button>
  );
}
