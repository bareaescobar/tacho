import { expect, test } from "@playwright/test";

test("avisos: botón de activar y preferencias que se guardan", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  await page.goto("/perfil#avisos");
  const card = page.locator("#avisos");
  await expect(card.getByText("Avisos", { exact: true })).toBeVisible();

  // Según el navegador: activar, ya activados, bloqueados (Chromium sin ventana) o guía de iPhone.
  await expect(
    card
      .getByRole("button", { name: "Activar avisos" })
      .or(card.getByText("Avisos activados en este dispositivo"))
      .or(card.getByText(/Has bloqueado los avisos/))
      .or(card.getByText("Añadir a pantalla de inicio")),
  ).toBeVisible();

  // Cada proyecto usa su propio interruptor: comparten la cuenta de pruebas.
  const names: Record<string, RegExp> = { "iphone-13": /Recordatorios/, "pixel-7": /Cambios/ };
  const name = names[test.info().project.name] ?? /Caídas/;
  const toggle = () => card.getByRole("switch", { name });
  const before = await toggle().isChecked();
  await toggle().setChecked(!before);
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(toggle()).toBeChecked({ checked: !before });
  await toggle().setChecked(before);
  await page.waitForLoadState("networkidle");
  await page.reload();
  await expect(toggle()).toBeChecked({ checked: before });
});

test("iPhone sin instalar: guía para añadir a la pantalla de inicio", async ({ browser }) => {
  const ctx = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: test.info().project.use.storageState as string,
    userAgent:
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1",
  });
  const page = await ctx.newPage();
  await page.goto("/perfil#avisos");
  await expect(page.getByText("Añadir a pantalla de inicio")).toBeVisible();
  await expect(page.getByRole("button", { name: "Activar avisos" })).toHaveCount(0);
  await ctx.close();
});
