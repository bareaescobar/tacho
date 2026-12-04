import { describe, expect, it } from "vitest";

import { voice } from "@/content/voice/es";
import {
  DEFAULT_SALERO,
  SALERO_LEVELS,
  isSaleroLevel,
  lineAt,
  pickLine,
  toSaleroLevel,
  variantsFor,
  type VoiceLine,
} from "@/lib/voice/pick";

const line: VoiceLine = { arte: ["a0", "a1", "a2"], normal: ["n0", "n1"] };

describe("niveles de salero", () => {
  it("por defecto es arte", () => {
    expect(DEFAULT_SALERO).toBe("arte");
  });

  it("valida y normaliza valores desconocidos", () => {
    expect(isSaleroLevel("arte")).toBe(true);
    expect(isSaleroLevel("normal")).toBe(true);
    expect(isSaleroLevel("mucho")).toBe(false);
    expect(isSaleroLevel(undefined)).toBe(false);
    expect(toSaleroLevel("normal")).toBe("normal");
    expect(toSaleroLevel("cualquiera")).toBe("arte");
    expect(toSaleroLevel(null)).toBe("arte");
  });
});

describe("pickLine", () => {
  it("elige del nivel pedido según el número aleatorio", () => {
    expect(pickLine(line, "arte", () => 0)).toBe("a0");
    expect(pickLine(line, "arte", () => 0.5)).toBe("a1");
    expect(pickLine(line, "arte", () => 0.99)).toBe("a2");
    expect(pickLine(line, "normal", () => 0.99)).toBe("n1");
  });

  it("no se sale del rango con valores raros", () => {
    expect(pickLine(line, "arte", () => 1)).toBe("a2");
    expect(pickLine(line, "arte", () => -3)).toBe("a0");
    expect(pickLine(line, "arte", () => Number.NaN)).toBe("a0");
  });

  it("si un nivel está vacío, usa el otro", () => {
    const onlyArte: VoiceLine = { arte: ["solo arte"], normal: [] };
    expect(variantsFor(onlyArte, "normal")).toEqual(["solo arte"]);
    expect(pickLine(onlyArte, "normal", () => 0)).toBe("solo arte");
  });

  it("devuelve cadena vacía si no hay ninguna variante", () => {
    expect(pickLine({ arte: [], normal: [] }, "arte")).toBe("");
  });
});

describe("lineAt", () => {
  it("rota por índice, también con negativos", () => {
    expect(lineAt(line, "arte", 0)).toBe("a0");
    expect(lineAt(line, "arte", 4)).toBe("a1");
    expect(lineAt(line, "arte", -1)).toBe("a2");
  });
});

describe("contenido de voice/es.ts", () => {
  const entries = Object.entries(voice) as [string, VoiceLine][];

  it.each(entries)("%s tiene texto en los dos niveles", (_key, value) => {
    for (const level of SALERO_LEVELS) {
      expect(value[level].length).toBeGreaterThan(0);
      for (const text of value[level]) expect(text.trim()).not.toBe("");
    }
  });

  it("cada momento (salvo la frase de cabecera) tiene de 3 a 5 variantes en arte", () => {
    for (const [key, value] of entries) {
      if (key === "catchphrase") continue;
      expect(value.arte.length, key).toBeGreaterThanOrEqual(3);
      expect(value.arte.length, key).toBeLessThanOrEqual(5);
    }
  });

  it("la frase de Tacho es la de siempre", () => {
    expect(voice.catchphrase.arte).toContain("¡Hoy es el mejor día de mi vida!");
  });
});
