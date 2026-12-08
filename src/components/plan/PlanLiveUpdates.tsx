"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { createClient } from "@/lib/supabase/client";

const PLAN_TABLES = [
  "plan_participants",
  "plan_places",
  "plan_events",
  "bring_items",
  "plan_photos",
  "expenses",
  "settlements",
  "raffles",
  "car_rides",
  "car_ride_passengers",
] as const;

/**
 * Ficha en directo (PLAN.md §9, H9): si otra persona responde, coge algo de
 * la lista o cambia el sitio, la ficha se refresca sola. Sin interfaz.
 */
export function PlanLiveUpdates({ planId }: { planId: string }) {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      // Agrupa ráfagas (una acción toca varias tablas).
      timer = setTimeout(() => router.refresh(), 350);
    };

    let channel = supabase.channel(`plan:${planId}`);
    for (const table of PLAN_TABLES) {
      channel = channel.on(
        "postgres_changes",
        { event: "*", schema: "public", table, filter: `plan_id=eq.${planId}` },
        refresh,
      );
    }
    channel = channel
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "plans", filter: `id=eq.${planId}` },
        refresh,
      )
      // Los votos no llevan plan_id: la RLS ya limita a mis planes.
      .on("postgres_changes", { event: "*", schema: "public", table: "poll_votes" }, refresh)
      .on("system", {}, (msg: { status?: string; message?: string }) => {
        if (msg.status === "error") console.error("[realtime] Ficha:", msg.message);
      });

    let subscribed = false;
    void supabase.auth.getSession().then(async ({ data }) => {
      // Realtime necesita el token para aplicar la RLS.
      if (data.session) await supabase.realtime.setAuth(data.session.access_token);
      channel.subscribe((status, err) => {
        if (status === "SUBSCRIBED") subscribed = true;
        if (err) console.error("[realtime] Ficha:", status, err);
      });
    });

    // Al volver a la pestaña, ponerse al día por si se perdió algo.
    const onVisible = () => {
      if (document.visibilityState === "visible" && subscribed) refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [planId, router]);

  return null;
}
