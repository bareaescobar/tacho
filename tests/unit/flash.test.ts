import { describe, expect, it } from "vitest";

import { voice } from "@/content/voice/es";
import { FLASH_KEYS, isFlashKey, withFlash, withoutFlash } from "@/lib/feedback/flash";

describe("avisos tras guardar", () => {
  it("añade la clave respetando query y ancla", () => {
    expect(withFlash("/plan/1", "guardado")).toBe("/plan/1?hecho=guardado");
    expect(withFlash("/plan/1?x=1", "lugar")).toBe("/plan/1?x=1&hecho=lugar");
    expect(withFlash("/plan/1#fotos", "recuerdo")).toBe("/plan/1?hecho=recuerdo#fotos");
  });

  it("quita solo el parámetro del aviso", () => {
    expect(withoutFlash("?hecho=guardado")).toBe("");
    expect(withoutFlash("?a=1&hecho=guardado")).toBe("?a=1");
  });

  it("valida claves y todas tienen texto de Tacho", () => {
    expect(isFlashKey("guardado")).toBe(true);
    expect(isFlashKey("toString")).toBe(false);
    expect(isFlashKey(3)).toBe(false);
    for (const key of Object.values(FLASH_KEYS)) expect(voice[key].arte.length).toBeGreaterThan(0);
  });
});
