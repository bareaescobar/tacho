import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

async function createPlan(page: import("@playwright/test").Page, title: string, template?: string) {
  await page.goto("/nuevo?modo=rapido");
  if (template) await page.getByRole("button", { name: template }).click();
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

test("quién trae qué en una barbacoa", async ({ page }) => {
  const title = `Barbacoa e2e ${uid()}`;
  await createPlan(page, title, "Barbacoa o en casa");

  const card = page.getByRole("region", { name: "Quién trae qué" });
  await expect(card).toBeVisible();
  await expect(card.getByText("Todavía no hay nada.", { exact: false })).toBeVisible();

  // Sugerencias de la plantilla.
  await card.getByRole("button", { name: "Añadir Hielo" }).click();
  await expect(card.getByText("Sin dueño")).toBeVisible();
  await expect(card.getByRole("button", { name: "Añadir Hielo" })).toHaveCount(0);

  await card.getByRole("button", { name: "Lo llevo yo: Hielo" }).click();
  await expect(card.getByText("Lo llevas tú")).toBeVisible();
  await card.getByRole("button", { name: "Ya lo tengo: Hielo" }).click();
  await expect(card.getByRole("button", { name: "Ya lo tengo: Hielo" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(card.getByText("Todo tiene dueño (1)")).toBeVisible();

  // Algo propio.
  await card.getByLabel("Añadir algo").fill("Altavoz");
  await card.getByLabel("Cantidad").fill("1");
  await card.getByRole("button", { name: "Añadir", exact: true }).click();
  await expect(card.getByText("Altavoz")).toBeVisible();
  await expect(card.getByLabel("Añadir algo")).toHaveValue("");
  // Quitar y deshacer: vuelve.
  await card.getByRole("button", { name: "Quitar Altavoz" }).click();
  await expect(card.getByText("Altavoz")).toHaveCount(0);
  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect(card.getByText("Altavoz")).toBeVisible();
  // Quitar de verdad: sigue quitado tras recargar.
  await card.getByRole("button", { name: "Quitar Altavoz" }).click();
  await expect(card.getByText("Altavoz")).toHaveCount(0);
  await page.waitForTimeout(6000);
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Quién trae qué" }).getByText("Altavoz"),
  ).toHaveCount(0);
});

test("añadir «Quién trae qué» desde el catálogo", async ({ page }) => {
  const title = `Rápido e2e ${uid()}`;
  await createPlan(page, title);
  await expect(page.getByRole("region", { name: "Quién trae qué" })).toHaveCount(0);

  await page.getByRole("link", { name: "Añadir al plan" }).click();
  const sheet = page.getByRole("dialog", { name: "Añadir al plan" });
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Añadir Quién trae qué" }).click();
  await expect(sheet.getByRole("button", { name: "Quitar Quién trae qué" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Quién trae qué" })).toBeVisible();
});
