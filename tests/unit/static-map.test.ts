import { describe, expect, it } from "vitest";

import { staticMapTiles, worldPixel } from "@/lib/maps/static-map";

describe("mini mapa", () => {
  it("proyección Web Mercator", () => {
    expect(worldPixel(0, 0, 0)).toEqual({ x: 128, y: 128 });
    const p = worldPixel(37.3826, -5.9963, 16);
    // Tesela de Triana a zoom 16.
    expect(Math.floor(p.x / 256)).toBe(31676);
    expect(Math.floor(p.y / 256)).toBe(25421);
  });

  it("cubre el recuadro con el punto en el centro", () => {
    const tiles = staticMapTiles(37.3826, -5.9963, { zoom: 16, width: 320, height: 160 });
    expect(tiles.length).toBeGreaterThanOrEqual(2);
    expect(tiles.length).toBeLessThanOrEqual(6);
    for (const t of tiles) {
      expect(t.url).toMatch(/^https:\/\/tile\.openstreetmap\.org\/16\/\d+\/\d+\.png$/);
      expect(t.left).toBeGreaterThan(-256);
      expect(t.left).toBeLessThan(320);
      expect(t.top).toBeGreaterThan(-256);
      expect(t.top).toBeLessThan(160);
    }
    // Recubre las cuatro esquinas.
    const covers = (x: number, y: number) =>
      tiles.some((t) => x >= t.left && x < t.left + 256 && y >= t.top && y < t.top + 256);
    expect(covers(0, 0) && covers(319, 0) && covers(0, 159) && covers(319, 159)).toBe(true);
  });

  it("da la vuelta al antimeridiano", () => {
    const tiles = staticMapTiles(0, 179.999, { zoom: 2, width: 512, height: 256 });
    expect(tiles.every((t) => /\/2\/[0-3]\/\d\.png$/.test(t.url))).toBe(true);
  });
});
