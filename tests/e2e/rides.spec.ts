import { expect, test, type Page } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

async function addStop(page: Page, planUrl: string, name: string) {
  await page.goto(`${planUrl}/lugar`);
  await page.getByLabel("Nombre").fill(name);
  await page.getByRole("button", { name: "Parada", exact: true }).click();
  const official = page.getByLabel("Es el lugar oficial del plan");
  if (await official.isChecked()) await official.uncheck();
  await page.getByRole("button", { name: "Guardar lugar" }).click();
  await page.waitForURL(planUrl, { timeout: 15_000 });
}

test("viaje: coches e itinerario con paradas", async ({ page }) => {
  test.setTimeout(90_000);
  const title = `Escapada ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByRole("button", { name: "Viaje o escapada" }).click();
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Mañana", exact: true }).click();
  await page.getByLabel(/Hora/).fill("10:00");
  await page.getByLabel("Añadir por nombre").fill("Ana");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  const planUrl = page.url().replace(/\?.*$/, "");

  // Coches: pongo el mío y subo a Ana.
  const rides = page.getByRole("region", { name: "Coches" });
  await expect(rides.getByText("Nadie ha puesto coche todavía.")).toBeVisible();
  await rides.getByRole("button", { name: "Llevo coche" }).click();
  await rides.getByLabel("Plazas libres").fill("2");
  await rides.getByLabel("Sale a las").fill("09:00");
  await rides.getByLabel("Desde (opcional)").fill("Triana");
  await rides.getByRole("button", { name: "Poner mi coche" }).click();
  const car = rides.getByRole("listitem", { name: "Coche de Prueba E2E" });
  await expect(car).toContainText("Desde Triana · Sale a las 09:00 · 2 libres", {
    timeout: 15_000,
  });
  await expect(rides.getByText("1 coche · 2 plazas libres")).toBeVisible();
  await car.getByLabel("Subir a alguien al coche de Prueba E2E").selectOption({ label: "Ana" });
  await expect(car.getByRole("list", { name: "Van con Prueba E2E" })).toContainText("Ana", {
    timeout: 15_000,
  });
  await expect(rides.getByText("1 coche · 1 plaza libre")).toBeVisible();
  await expect(rides.getByRole("link", { name: "Enviar coches al grupo" })).toHaveAttribute(
    "href",
    /Coches.*Triana.*Ana/,
  );
  await car.getByRole("button", { name: "Bajar a Ana del coche" }).click();
  await expect(rides.getByText("1 coche · 2 plazas libres")).toBeVisible({ timeout: 15_000 });

  // Itinerario: dos paradas, reordenar y ruta completa.
  await addStop(page, planUrl, "Mirador");
  await addStop(page, planUrl, "Alhambra");
  const itinerary = page.getByRole("region", { name: "Itinerario" });
  await expect(itinerary.getByRole("listitem")).toHaveText([/Mirador/, /Alhambra/]);
  await expect(itinerary.getByRole("link", { name: "Ruta completa" })).toHaveAttribute(
    "href",
    /google\.com\/maps\/dir\/\?api=1&origin=Mirador&destination=Alhambra/,
  );
  await itinerary.getByRole("button", { name: "Bajar Mirador" }).click();
  await expect(itinerary.getByRole("listitem")).toHaveText([/Alhambra/, /Mirador/], {
    timeout: 15_000,
  });
  await itinerary.getByLabel("Hora de Alhambra").fill("11:30");
  await itinerary.getByLabel("Hora de Alhambra").blur();
  await page.waitForTimeout(1500);
  await page.reload();
  await expect(
    page.getByRole("region", { name: "Itinerario" }).getByLabel("Hora de Alhambra"),
  ).toHaveValue("11:30");
});
