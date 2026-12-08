import { describe, expect, it } from "vitest";

import { groupByMonth, ratingFace, reviewSchema } from "@/lib/diary";
import { fitWithin, isOwnPhotoPath, photoPath } from "@/lib/photos";

describe("fotos", () => {
  it("reduce al lado máximo sin agrandar", () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
    expect(fitWithin(0, 600)).toEqual({ width: 0, height: 0 });
  });

  it("rutas del bucket por plan y persona", () => {
    const p = photoPath("plan-1", "user-1", "abc-123", "image/webp");
    expect(p).toBe("plan-1/user-1/abc-123.webp");
    expect(photoPath("plan-1", "user-1", "x", "image/jpeg")).toMatch(/\.jpg$/);
    expect(isOwnPhotoPath(p, "plan-1", "user-1")).toBe(true);
    expect(isOwnPhotoPath(p, "plan-1", "user-2")).toBe(false);
    expect(isOwnPhotoPath("plan-1/user-1/../x.webp", "plan-1", "user-1")).toBe(false);
  });
});

describe("diario", () => {
  it("valida la valoración", () => {
    const ok = reviewSchema.safeParse({ rating: 5, tags: ["risas", "risas"], note: "  genial  " });
    expect(ok.success && ok.data).toEqual({ rating: 5, tags: ["risas"], note: "genial" });
    expect(reviewSchema.safeParse({ rating: 0, tags: [] }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 3, tags: ["otra"] }).success).toBe(false);
    expect(reviewSchema.safeParse({ rating: 3, tags: [], note: "x".repeat(1001) }).success).toBe(
      false,
    );
  });

  it("caras", () => {
    expect(ratingFace(5)?.label).toBe("Genial");
    expect(ratingFace(null)).toBeNull();
  });

  it("agrupa por mes en Madrid, lo más reciente primero", () => {
    const groups = groupByMonth([
      { id: "a", startsAt: "2026-11-30T23:30:00Z" }, // 1 dic en Madrid
      { id: "b", startsAt: "2026-11-10T10:00:00Z" },
      { id: "c", startsAt: "2026-12-05T10:00:00Z" },
      { id: "d", startsAt: null },
    ]);
    expect(groups.map((g) => g.label)).toEqual(["Diciembre 2026", "Noviembre 2026", "Sin fecha"]);
    expect(groups[0].entries.map((e) => e.id)).toEqual(["c", "a"]);
  });
});
