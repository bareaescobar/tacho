"use client";

import { useEffect } from "react";

/**
 * Con la app instalada, el service worker nuevo toma el control en segundo
 * plano pero la pantalla abierta seguía con la versión vieja. Aquí: se busca
 * versión nueva al volver a la app y, cuando el nuevo toma el control, se
 * recarga una vez para enseñarla.
 */
export function SwAutoUpdate() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const sw = navigator.serviceWorker;
    const hadController = !!sw.controller;
    let reloaded = false;

    const onControllerChange = () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      window.location.reload();
    };
    const checkForUpdate = () => {
      if (document.visibilityState !== "visible") return;
      sw.getRegistration()
        .then((r) => r?.update())
        .catch((err) => console.warn("[pwa] No se pudo buscar actualización:", err));
    };

    sw.addEventListener("controllerchange", onControllerChange);
    document.addEventListener("visibilitychange", checkForUpdate);
    checkForUpdate();
    return () => {
      sw.removeEventListener("controllerchange", onControllerChange);
      document.removeEventListener("visibilitychange", checkForUpdate);
    };
  }, []);
  return null;
}
