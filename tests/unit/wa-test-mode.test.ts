import { describe, expect, it } from "vitest";

import { whatsappLink } from "@/lib/whatsapp/messages";
import { isAllowedInTestMode, parseWhatsAppLink } from "@/lib/whatsapp/test-mode";

describe("modo pruebas de WhatsApp", () => {
  it("lee enlaces a una persona y de elegir chat", () => {
    expect(parseWhatsAppLink(whatsappLink("¡Hola, Tati!", "+34600111222"))).toEqual({
      phone: "34600111222",
      text: "¡Hola, Tati!",
    });
    expect(parseWhatsAppLink(whatsappLink("Plan 🎾"))).toEqual({ phone: null, text: "Plan 🎾" });
    expect(parseWhatsAppLink("https://api.whatsapp.com/send?phone=34600111222&text=hey")).toEqual({
      phone: "34600111222",
      text: "hey",
    });
  });

  it("ignora lo que no es WhatsApp", () => {
    expect(parseWhatsAppLink("https://chat.whatsapp.com/AbC123")).toBeNull();
    expect(parseWhatsAppLink("/plan/1")).toBeNull();
    expect(parseWhatsAppLink("https://maps.google.com")).toBeNull();
  });

  it("solo deja abrir los números permitidos", () => {
    const allowed = ["+34600111222", "+34 611 22 33 44"];
    expect(isAllowedInTestMode({ phone: "34600111222", text: "" }, allowed)).toBe(true);
    expect(isAllowedInTestMode({ phone: "34611223344", text: "" }, allowed)).toBe(true);
    expect(isAllowedInTestMode({ phone: "34699999999", text: "" }, allowed)).toBe(false);
    expect(isAllowedInTestMode({ phone: null, text: "" }, allowed)).toBe(false);
  });
});
