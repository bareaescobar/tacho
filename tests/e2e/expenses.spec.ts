import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("gastos: apuntar, repartir, balance, pagar y resumen", async ({ page }) => {
  const title = `Barbacoa gastos ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByRole("button", { name: "Barbacoa o en casa" }).click();
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByLabel("Añadir por nombre").fill("Ana");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  const card = page.getByRole("region", { name: "Gastos" });
  await expect(card.getByText("Nada apuntado todavía")).toBeVisible();

  // Desde "Quién trae qué": lo llevo yo → apuntar gasto (rellena el concepto).
  const bring = page.getByRole("region", { name: "Quién trae qué" });
  await bring.getByRole("button", { name: "Añadir Carbón" }).click();
  await bring.getByRole("button", { name: "Lo llevo yo: Carbón" }).click();
  await bring.getByRole("link", { name: "Apuntar gasto: Carbón" }).click();
  const form = card.getByRole("form", { name: "Nuevo gasto" });
  await expect(form.getByLabel("Concepto")).toHaveValue("Carbón");

  await form.getByLabel("Importe (€)").fill("30");
  await form.getByRole("checkbox", { name: "Ana" }).check();
  await form.getByRole("button", { name: "Guardar gasto" }).click();

  await expect(card.getByText("Total 30,00 €")).toBeVisible();
  await expect(page.locator("[data-sonner-toast]").first()).toBeVisible();
  await expect(card.getByText("Te deben 15,00 €")).toBeVisible();
  const transfers = card.getByRole("list", { name: "Transferencias" });
  await expect(transfers.getByText("15,00 €")).toBeVisible();
  await expect(card.getByRole("link", { name: "Enviar resumen al grupo" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\?text=.*Cuentas.*Ana.*15%2C00/,
  );

  // Por partes: 2 partes yo, 1 Ana.
  await card.getByRole("button", { name: "Añadir gasto" }).click();
  await form.getByLabel("Concepto").fill("Cerveza");
  await form.getByLabel("Importe (€)").fill("9");
  await form.getByRole("radio", { name: "Por partes" }).click();
  await form.getByLabel(/^Partes de Prueba E2E/).fill("2");
  await form.getByLabel("Partes de Ana").fill("1");
  await form.getByRole("button", { name: "Guardar gasto" }).click();
  await expect(card.getByText("Te deben 18,00 €")).toBeVisible({ timeout: 15_000 });

  // Ana me paga.
  await card.getByRole("button", { name: /^Pagado: Ana a Tú/ }).click();
  await expect(card.getByText("✅ Estáis en paz.")).toBeVisible();
  await expect(card.getByText("Estás en paz")).toBeVisible();

  // Quitar un gasto vuelve a dejar deuda (a favor de Ana tras su pago).
  await card.getByText(/^Ver gastos/).click();
  await card.getByRole("button", { name: "Quitar gasto Cerveza" }).click();
  await expect(card.getByText("Debes 3,00 €")).toBeVisible({ timeout: 15_000 });

  // Gasto rápido: «Pagué 10» se reparte entre los que van.
  const quick = card.getByRole("form", { name: "Gasto rápido" });
  await quick.getByLabel("Pagué (€)").fill("10");
  await quick.getByRole("button", { name: "Apuntar" }).click();
  await expect(card.getByText("Total 40,00 €")).toBeVisible();
});
