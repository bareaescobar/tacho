"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";

import { FLASH_KEYS, FLASH_PARAM, isFlashKey, withoutFlash } from "@/lib/feedback/flash";

import { useTachoToast } from "./useTachoToast";

/** Enseña el aviso de `?hecho=…` tras una redirección y limpia la URL. */
export function FlashToast() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const show = useTachoToast();
  const flash = params.get(FLASH_PARAM);

  useEffect(() => {
    if (!flash) return;
    if (isFlashKey(flash)) show(FLASH_KEYS[flash], { id: `flash-${flash}` });
    router.replace(`${pathname}${withoutFlash(params.toString())}${window.location.hash}`, {
      scroll: false,
    });
  }, [flash, params, pathname, router, show]);

  return null;
}
