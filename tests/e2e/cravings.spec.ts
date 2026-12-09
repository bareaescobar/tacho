import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("me apetece: lanzarlo a la cuadrilla, compartir y cancelar", async ({ page }) => {
  // Cuadrilla propia para la prueba.
  const crew = `Cañas ${uid()}`;
  await page.goto("/personas");
  const details = page.locator("details", { hasText: "Nueva cuadrilla" });
  if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
  await page.getByLabel("Nombre de la cuadrilla").fill(crew);
  await page.getByRole("button", { name: "Crear cuadrilla" }).click();
  await expect(page.getByRole("heading", { level: 1, name: new RegExp(crew) })).toBeVisible({
    timeout: 15_000,
  });

  await page.goto("/me-apetece");
  await page.getByRole("button", { name: new RegExp(crew) }).click();
  await page.getByRole("button", { name: "un café", exact: true }).click();
  await expect(page.getByLabel("Me apetece…")).toHaveValue("un café");
  await page.getByLabel("Por dónde (opcional)").fill("Triana");
  await page.getByRole("button", { name: "Lanzar a la cuadrilla" }).click();
  await page.waitForURL(/\/me-apetece\/[0-9a-f-]{36}\?nuevo=1/, { timeout: 15_000 });

  const card = page.getByRole("article", {
    name: /☕ Me apetece un café (hoy|mañana) sobre las \d\d:\d\d por Triana/,
  });
  await expect(card).toBeVisible();
  await expect(card.getByText("De momento, solo Prueba E2E")).toBeVisible();
  await expect(card.getByRole("link", { name: "Mandar al grupo" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\?text=.*Me%20apetece%20un%20caf.*%2Fme-apetece%2F/,
  );

  // En Inicio, con su crew.
  await page.goto("/");
  const home = page.getByRole("region", { name: "Me apetece…" });
  const mine = home
    .getByRole("article", { name: /un café .* por Triana/ })
    .filter({ hasText: crew });
  await expect(mine).toBeVisible();
  await mine.getByRole("button", { name: "Cancelar" }).click();
  await expect(mine).toHaveCount(0, { timeout: 15_000 });

  // Limpieza: salir de la cuadrilla.
  await page.goto("/personas");
  await page.getByRole("link", { name: new RegExp(crew) }).click();
  await page.getByRole("button", { name: "Salir de la cuadrilla" }).click();
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await page.waitForURL(/\/personas$/, { timeout: 15_000 });
});
