import "server-only";

import { createClient } from "@/lib/supabase/server";

export type RideView = {
  id: string;
  driverId: string;
  seats: number;
  from: string | null;
  departureAt: string | null;
  passengerIds: string[];
};

export async function getRides(planId: string): Promise<RideView[]> {
  const supabase = await createClient();
  const [{ data: rides, error }, { data: passengers, error: pError }] = await Promise.all([
    supabase
      .from("car_rides")
      .select("id, driver_participant_id, seats, from_text, departure_at")
      .eq("plan_id", planId)
      .order("created_at"),
    supabase
      .from("car_ride_passengers")
      .select("ride_id, participant_id")
      .eq("plan_id", planId)
      .order("created_at"),
  ]);
  if (error) console.error("[rides] Coches:", error);
  if (pError) console.error("[rides] Pasajeros:", pError);
  return (rides ?? []).map((r) => ({
    id: r.id,
    driverId: r.driver_participant_id,
    seats: r.seats,
    from: r.from_text,
    departureAt: r.departure_at,
    passengerIds: (passengers ?? []).filter((p) => p.ride_id === r.id).map((p) => p.participant_id),
  }));
}
