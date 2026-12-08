"use server";

import { revalidatePath } from "next/cache";

import { rideSchema } from "@/lib/car-rides";
import { resolveWhen } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";

export type RideResult = { ok: true } | { ok: false; message: string };

const ERRORS: Record<string, string> = {
  plan_closed: "Este plan ya está cerrado.",
  module_not_installed: "Este plan no tiene coches.",
  already_driver: "Ya tienes un coche puesto.",
  ride_full: "Ese coche ya va lleno.",
  invalid_passenger: "Esa persona no puede ir en ese coche.",
  not_allowed: "No puedes cambiar ese coche.",
};

function fail(error: { message?: string } | null, fallback: string): RideResult {
  const key = Object.keys(ERRORS).find((k) => error?.message?.includes(k));
  return { ok: false, message: key ? ERRORS[key] : fallback };
}

export async function addRide(
  planId: string,
  input: { seats: string; from: string; time: string; planDay: string | null },
): Promise<RideResult> {
  const parsed = rideSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { seats, from, time } = parsed.data;
  const departure =
    time && input.planDay ? resolveWhen({ shortcut: "date", date: input.planDay, time }) : null;
  const supabase = await createClient();
  const { error } = await supabase.rpc("add_car_ride", {
    p_plan_id: planId,
    p_seats: seats,
    p_from: from || undefined,
    p_departure_at: departure?.startsAt,
  });
  if (error) {
    console.error("[rides] add_car_ride:", error);
    return fail(error, "No hemos podido poner el coche. Inténtalo otra vez.");
  }
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function deleteRide(planId: string, rideId: string): Promise<RideResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_car_ride", { p_ride_id: rideId });
  if (error) {
    console.error("[rides] delete_car_ride:", error);
    return fail(error, "No hemos podido quitar el coche.");
  }
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function joinRide(
  planId: string,
  rideId: string,
  participantId?: string,
): Promise<RideResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("join_car_ride", {
    p_ride_id: rideId,
    p_participant_id: participantId,
  });
  if (error) {
    console.error("[rides] join_car_ride:", error);
    return fail(error, "No hemos podido subirte al coche.");
  }
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}

export async function leaveRide(
  planId: string,
  rideId: string,
  participantId?: string,
): Promise<RideResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_car_ride", {
    p_ride_id: rideId,
    p_participant_id: participantId,
  });
  if (error) {
    console.error("[rides] leave_car_ride:", error);
    return fail(error, "No hemos podido bajarte del coche.");
  }
  revalidatePath(`/plan/${planId}`);
  return { ok: true };
}
