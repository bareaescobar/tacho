import { describe, expect, it } from "vitest";

import {
  freeSeats,
  myRide,
  rideSchema,
  ridesLines,
  rideTotals,
  withoutRide,
  type Ride,
} from "@/lib/car-rides";
import { routeLink } from "@/lib/maps";

const rides: Ride[] = [
  { id: "r1", driverId: "ana", seats: 3, passengerIds: ["luis", "eva"] },
  { id: "r2", driverId: "pepe", seats: 2, passengerIds: [] },
];

describe("coches", () => {
  it("plazas libres y totales", () => {
    expect(freeSeats(rides[0])).toBe(1);
    expect(rideTotals(rides)).toEqual({ cars: 2, seats: 5, taken: 2, free: 3 });
  });

  it("quién se queda sin coche", () => {
    const people = [
      { id: "ana", attending: true },
      { id: "luis", attending: true },
      { id: "marta", attending: true },
      { id: "juan", attending: false },
    ];
    expect(withoutRide(people, rides).map((p) => p.id)).toEqual(["marta"]);
  });

  it("mi coche", () => {
    expect(myRide(rides, "ana")).toEqual({ ride: rides[0], driving: true });
    expect(myRide(rides, "eva")?.driving).toBe(false);
    expect(myRide(rides, "marta")).toBeNull();
    expect(myRide(rides, null)).toBeNull();
  });

  it("texto para WhatsApp", () => {
    const names: Record<string, string> = { ana: "Ana", luis: "Luis", eva: "Eva", pepe: "Pepe" };
    expect(
      ridesLines([{ ...rides[0], from: "Triana", time: "18:00" }, rides[1]], (id) => names[id]),
    ).toEqual([
      "🚗 Ana (desde Triana, 18:00): Luis, Eva · 1 libre",
      "🚗 Pepe: nadie aún · 2 libres",
    ]);
  });

  it("valida", () => {
    expect(rideSchema.safeParse({ seats: "3", from: " Triana ", time: "" }).data).toEqual({
      seats: 3,
      from: "Triana",
      time: "",
    });
    expect(rideSchema.safeParse({ seats: "0" }).success).toBe(false);
    expect(rideSchema.safeParse({ seats: "9" }).success).toBe(false);
    expect(rideSchema.safeParse({ seats: "2", time: "25:00" }).success).toBe(false);
  });
});

describe("itinerario: ruta", () => {
  it("necesita dos paradas", () => {
    expect(routeLink([{ name: "Sevilla" }])).toBeNull();
  });
  it("origen, paradas y destino", () => {
    const url = new URL(
      routeLink([
        { name: "Sevilla" },
        { name: "Mirador", lat: 37.1, lng: -3.5 },
        { name: "Granada", address: "Centro" },
      ])!,
    );
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/dir/");
    expect(url.searchParams.get("origin")).toBe("Sevilla");
    expect(url.searchParams.get("waypoints")).toBe("37.1,-3.5");
    expect(url.searchParams.get("destination")).toBe("Granada, Centro");
  });
});
