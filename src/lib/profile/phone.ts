/**
 * Teléfonos en formato E.164 (+34600111222). Si no lleva prefijo
 * internacional, se asume España.
 */
const E164 = /^\+[1-9]\d{6,14}$/;

export function isE164(value: string): boolean {
  return E164.test(value);
}

export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let value = input.trim().replace(/[\s.\-()/]/g, "");
  if (value === "") return null;
  if (value.startsWith("00")) value = `+${value.slice(2)}`;
  if (!value.startsWith("+")) {
    // Número español de 9 cifras (móvil 6/7, fijo 8/9).
    if (/^[6789]\d{8}$/.test(value)) value = `+34${value}`;
    else return null;
  }
  return isE164(value) ? value : null;
}

/** Para `wa.me/<tel>`: sin el "+". */
export function phoneForWhatsApp(e164: string): string {
  return e164.replace(/^\+/, "");
}
