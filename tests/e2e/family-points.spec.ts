import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("family points: sumar, ver la pista en un plan y gastar", async ({ page }) => {
  await page.goto("/perfil");
  await page.getByRole("link", { name: "⚖️ Family points" }).click();
  await expect(page).toHaveURL(/\/puntos$/);
  const balance = page.getByTestId("fp-balance");
  const start = Number((await balance.textContent())!.replace(/\D+$/, "").trim());

  await page.getByRole("button", { name: /Me quedo con los niños/ }).click();
  await expect(balance).toHaveText(`${start + 2} FP`);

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
  const form = page.getByRole("form", { name: "Apuntar puntos" });
  await expect(form.getByLabel("Puntos")).toHaveValue("5");
  await expect(form.getByLabel("Motivo")).toHaveValue(new RegExp(title));
  await form.getByRole("button", { name: "Gastar puntos" }).click();
  await expect(balance).toHaveText(`${start - 3} FP`);
});
