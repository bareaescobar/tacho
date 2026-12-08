import { describe, expect, it } from "vitest";

import { parsePhotonResponse, photonSearchUrl } from "@/lib/maps/photon";

// Respuesta real de Photon (recortada).
const SAMPLE = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: {
        osm_type: "N",
        osm_id: 5202188921,
        osm_key: "amenity",
        osm_value: "restaurant",
        housenumber: "11",
        name: "Casa Morales",
        street: "Calle García de Vinuesa",
        city: "Sevilla",
        state: "Andalucía",
        country: "España",
      },
      geometry: { type: "Point", coordinates: [-5.9946141, 37.3865275] },
    },
    {
      type: "Feature",
      properties: { osm_type: "W", osm_id: 1, street: "Calle Betis", city: "Sevilla" },
      geometry: { type: "Point", coordinates: [-6.0, 37.38] },
    },
    {
      type: "Feature",
      properties: {
        osm_type: "N",
        osm_id: 2,
        name: "Casa Morales",
        street: "Calle García de Vinuesa",
        housenumber: "11",
        city: "Sevilla",
      },
      geometry: { type: "Point", coordinates: [-5.99, 37.38] },
    },
    { type: "Feature", properties: { name: "Sin coordenadas" }, geometry: { type: "Point" } },
    {
      type: "Feature",
      properties: { osm_id: 3 },
      geometry: { type: "Point", coordinates: [1, 2] },
    },
  ],
};

describe("Photon", () => {
  it("convierte resultados en sugerencias", () => {
    expect(parsePhotonResponse(SAMPLE)).toEqual([
      {
        id: "N5202188921",
        name: "Casa Morales",
        address: "Calle García de Vinuesa 11, Sevilla",
        lat: 37.3865275,
        lng: -5.9946141,
      },
      { id: "W1", name: "Calle Betis", address: "Sevilla", lat: 37.38, lng: -6 },
    ]);
  });
  it("tolera respuestas raras", () => {
    expect(parsePhotonResponse(null)).toEqual([]);
    expect(parsePhotonResponse({ features: "x" })).toEqual([]);
  });
  it("URL con sesgo y mínimo de 3 letras", () => {
    expect(photonSearchUrl("ba")).toBeNull();
    expect(photonSearchUrl("  bar   paco ", { bias: { lat: 37.389, lng: -5.984 } })).toBe(
      "https://photon.komoot.io/api/?q=bar+paco&limit=6&lat=37.389&lon=-5.984",
    );
  });
});
