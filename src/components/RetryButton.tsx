"use client";

import { RotateCw } from "lucide-react";

import { Button } from "@/components/ui/button";

export function RetryButton({ onRetry }: { onRetry?: () => void }) {
  return (
    <Button size="lg" onClick={onRetry ?? (() => window.location.reload())}>
      <RotateCw className="size-5" aria-hidden />
      Reintentar
    </Button>
  );
}
