"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { NEW_PLAN_ITEM } from "./nav";

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** Atajos de teclado en PC (PLAN.md §7): `N` abre "Nuevo plan". */
export function KeyboardShortcuts() {
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isTyping(event.target)) return;
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        router.push(NEW_PLAN_ITEM.href);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [router]);

  return null;
}
