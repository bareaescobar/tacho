import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("cuadrillas: crear, invitar y montar un plan con ella", async ({ page, browser, baseURL }) => {
  const name = `Pádel ${uid()}`;
  await page.goto("/personas");
  const details = page.locator("details", { hasText: "Nueva cuadrilla" });
  if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
  await page.getByLabel("Nombre de la cuadrilla").fill(name);
  await page.getByRole("button", { name: "Icono 🎾" }).click();
  await page.getByRole("button", { name: "Crear cuadrilla" }).click();

  await expect(page.getByRole("heading", { level: 1, name: new RegExp(name) })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByText("Prueba E2E (tú)")).toBeVisible();
  const invite = page.getByRole("link", { name: "Invitar por WhatsApp" });
  await expect(invite).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=.*%2Fc%2F/);
  const link = (await page.getByText(/\/c\/[A-Za-z0-9_-]+$/).textContent())!.trim();
  const path = new URL(link).pathname;

  // Alguien sin sesión abre el enlace: ve la cuadrilla y le pide entrar.
  const guest = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const guestPage = await guest.newPage();
  await guestPage.goto(path);
  await expect(guestPage.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(guestPage.getByRole("link", { name: "Entrar para unirme" })).toHaveAttribute(
    "href",
    /\/entrar\?next=%2Fc%2F/,
  );
  await guest.close();

  // Un enlace roto.
  await page.goto("/c/no-existe-este-enlace");
  await expect(page.getByText("Este enlace ya no vale")).toBeVisible();

  // Nuevo plan con la cuadrilla: llega ya elegida.
  await page.goBack();
  await page.getByRole("link", { name: `Nuevo plan con ${name}` }).click();
  await page.waitForURL(/\/nuevo\?cuadrilla=/);
  await expect(page.getByRole("heading", { level: 1, name: "Nuevo plan" })).toBeVisible();
  if ((await page.getByRole("link", { name: "Modo rápido" }).count()) > 0) {
    await page.getByRole("link", { name: "Modo rápido" }).click();
    await page.waitForURL(/modo=rapido&cuadrilla=/);
  }
  await expect(page.getByRole("button", { name: new RegExp(name) })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByLabel("Qué").fill(`Partido ${name}`);
  await page.getByRole("button", { name: "Crear plan" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `Partido ${name}` })).toBeVisible({
    timeout: 15_000,
  });

  await expect(page.getByRole("link", { name: new RegExp(name) })).toHaveAttribute(
    "href",
    /\/personas\/cuadrilla\//,
  );

  // Aparece en Personas y se puede salir.
  await page.goto("/personas");
  await page.getByRole("link", { name: new RegExp(name) }).click();
  await page.getByRole("button", { name: "Salir de la cuadrilla" }).click();
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await page.waitForURL(/\/personas$/, { timeout: 15_000 });
  await expect(page.getByRole("link", { name: new RegExp(name) })).toHaveCount(0);
});
