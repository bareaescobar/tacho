import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("regalo: la dedicatoria y el botón para abrirlo", async ({ page }) => {
  await page.goto("/regalo");
  await expect(page.locator("figure figcaption")).toHaveText(/^Para /);
  await page.getByRole("button", { name: "Abrir mi regalo" }).click();
  await expect(page).not.toHaveURL(/\/regalo/);
});

test("buscar un plan y repetirlo con su sitio", async ({ page }) => {
  const title = `Tapeo buscar ${uid()}`;
  await page.goto("/nuevo");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByLabel("Sitio", { exact: true }).fill("Bodeguita Romero");
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);

  // Buscar por el sitio, sin tildes ni mayúsculas.
  await page.goto("/");
  await page.getByRole("link", { name: "Buscar planes" }).click();
  await page.getByRole("searchbox", { name: "Buscar planes" }).fill("bodeguita romero");
  await page.keyboard.press("Enter");
  const results = page.getByRole("region", { name: "Resultados" });
  await expect(results.getByText(title)).toBeVisible();
  await results.getByText(title).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);

  // Repetir: mismo título y sitio, sin fecha.
  await page.getByRole("link", { name: "Repetir plan" }).click();
  await expect(page).toHaveURL(/\/nuevo\?repetir=/);
  await expect(page.getByLabel("Qué")).toHaveValue(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByLabel("Sitio", { exact: true })).toHaveValue("Bodeguita Romero");
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByText("Bodeguita Romero").first()).toBeVisible();
});

test("resumen del año", async ({ page }) => {
  await page.goto("/resumen");
  await expect(page).toHaveURL(/\/resumen\/\d{4}$/);
  await expect(page.getByRole("heading", { level: 1, name: /^Tu \d{4} en Tacho$/ })).toBeVisible();
});

test("privacidad: pública, sin iniciar sesión", async ({ browser }) => {
  const ctx = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const page = await ctx.newPage();
  await page.goto("/privacidad");
  await expect(page).toHaveURL(/\/privacidad$/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacidad en Tacho" })).toBeVisible();
  await page.goto("/entrar");
  await expect(page.getByRole("link", { name: "Privacidad" })).toHaveAttribute(
    "href",
    "/privacidad",
  );
  await ctx.close();
});
