import { describe, expect, it } from "vitest";

import { normalizePhone, phoneForWhatsApp } from "@/lib/profile/phone";
import {
  displayNameSchema,
  emailSchema,
  initials,
  needsOnboarding,
  profileFormSchema,
} from "@/lib/profile/schema";

describe("normalizePhone", () => {
  it("convierte números españoles a E.164", () => {
    expect(normalizePhone("600 11 22 33")).toBe("+34600112233");
    expect(normalizePhone("954-12-34-56")).toBe("+34954123456");
    expect(normalizePhone("+34 600112233")).toBe("+34600112233");
    expect(normalizePhone("0034600112233")).toBe("+34600112233");
  });

  it("acepta números de otros países con prefijo", () => {
    expect(normalizePhone("+44 7700 900123")).toBe("+447700900123");
  });

  it("devuelve null si no es válido o está vacío", () => {
    expect(normalizePhone("")).toBeNull();
    expect(normalizePhone("   ")).toBeNull();
    expect(normalizePhone(null)).toBeNull();
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("500112233")).toBeNull();
    expect(normalizePhone("+0123456789")).toBeNull();
    expect(normalizePhone("hola")).toBeNull();
  });

  it("quita el + para wa.me", () => {
    expect(phoneForWhatsApp("+34600112233")).toBe("34600112233");
  });
});

describe("displayNameSchema", () => {
  it("recorta y junta espacios", () => {
    expect(displayNameSchema.parse("  Tacho   de Triana ")).toBe("Tacho de Triana");
  });

  it("exige nombre y máximo 40 caracteres", () => {
    expect(displayNameSchema.safeParse("   ").success).toBe(false);
    expect(displayNameSchema.safeParse("a".repeat(41)).success).toBe(false);
    expect(displayNameSchema.safeParse("a".repeat(40)).success).toBe(true);
  });
});

describe("profileFormSchema", () => {
  it("teléfono opcional y normalizado", () => {
    expect(profileFormSchema.parse({ displayName: "Tacho" })).toEqual({
      displayName: "Tacho",
      phone: null,
    });
    expect(profileFormSchema.parse({ displayName: "Tacho", phone: "600112233" }).phone).toBe(
      "+34600112233",
    );
  });

  it("da un error claro si el teléfono no vale", () => {
    const result = profileFormSchema.safeParse({ displayName: "Tacho", phone: "123" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Ese teléfono no parece válido.");
  });
});

describe("emailSchema", () => {
  it("normaliza y valida", () => {
    expect(emailSchema.parse("  Tacho@Triana.ES ")).toBe("tacho@triana.es");
    expect(emailSchema.safeParse("tacho@").success).toBe(false);
  });
});

describe("needsOnboarding", () => {
  it("hace falta si no hay perfil, nombre o fecha de onboarding", () => {
    expect(needsOnboarding(null)).toBe(true);
    expect(needsOnboarding({ display_name: "", onboarded_at: "2026-12-07T10:00:00Z" })).toBe(true);
    expect(needsOnboarding({ display_name: "Tacho", onboarded_at: null })).toBe(true);
    expect(needsOnboarding({ display_name: "Tacho", onboarded_at: "2026-12-07T10:00:00Z" })).toBe(
      false,
    );
  });
});

describe("initials", () => {
  it("usa la primera y la última palabra", () => {
    expect(initials("Juan Carlos")).toBe("JC");
    expect(initials("tacho")).toBe("T");
    expect(initials("María de la O Pérez")).toBe("MP");
    expect(initials("  ")).toBe("?");
  });
});
