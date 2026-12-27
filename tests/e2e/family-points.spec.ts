import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

// Los tres dispositivos usan la misma cuenta a la vez: se comprueba el historial, no el saldo.
test("family points: sumar, ver la pista en un plan y gastar", async ({ page }) => {
  await page.goto("/perfil");
  await page.getByRole("link", { name: "⚖️ Family points" }).click();
  await expect(page).toHaveURL(/\/puntos$/);
  await expect(page.getByTestId("fp-balance")).toHaveText(/^-?\d+ FP$/);

  const chore = `Tender la ropa ${uid()}`;
  const form = page.getByRole("form", { name: "Apuntar puntos" });
  await form.getByLabel("Puntos").fill("3");
  await form.getByLabel("Motivo").fill(chore);
  await form.getByRole("button", { name: "Sumar puntos" }).click();
  const history = page.getByRole("list", { name: "Apuntes" });
  await expect(history.getByRole("listitem").filter({ hasText: chore })).toContainText("+3");

  // Un plan de viaje cuesta ~5 FP.
  const title = `Escapada ${uid()}`;
  await page.goto("/nuevo");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Viaje" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  const hint = page.getByRole("link", { name: /Este plan: ~5 FP · tienes/ });
  await expect(hint).toBeVisible();
  await hint.click();
  await expect(page).toHaveURL(/\/puntos\?plan=/);
  await expect(form.getByLabel("Puntos")).toHaveValue("5");
  await expect(form.getByLabel("Motivo")).toHaveValue(new RegExp(title));
  await form.getByRole("button", { name: "Gastar puntos" }).click();
  await expect(history.getByRole("listitem").filter({ hasText: title })).toContainText("-5");
});
