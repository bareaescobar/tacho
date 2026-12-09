import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("ruleta: sorteo verificable y equipos", async ({ page }) => {
  const title = `Fútbol ruleta ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByRole("button", { name: "Partido" }).click();
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  for (const n of ["Ana", "Luis", "Eva"]) {
    await page.getByLabel("Añadir por nombre").fill(n);
    await page.getByRole("button", { name: "Añadir", exact: true }).click();
  }
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  const card = page.getByRole("region", { name: "Ruleta" });
  const form = card.getByRole("form", { name: "Nuevo sorteo" });
  // Solo voy yo: por defecto entran todos.
  await form.getByRole("button", { name: "¿Quién conduce?" }).click();
  await form.getByRole("button", { name: "Girar la ruleta" }).click();
  await expect(card.getByRole("status")).toContainText(/Le toca a (Prueba E2E|Ana|Luis|Eva)/, {
    timeout: 15_000,
  });

  // Equipos.
  await form.getByRole("radio", { name: "Equipos" }).click();
  await form.getByLabel("Número de equipos").fill("2");
  await form.getByRole("button", { name: "Hacer equipos" }).click();
  await expect(card.getByRole("status").getByText("Equipo 2")).toBeVisible({ timeout: 15_000 });

  // Historial: los dos sorteos se pueden comprobar con su semilla.
  await card.getByText(/^Sorteos anteriores \(2\)/).click();
  await card.getByRole("button", { name: "Comprobar sorteo: ¿Quién conduce?" }).click();
  await card.getByRole("button", { name: "Comprobar sorteo: Equipos (2)" }).click();
  await expect(card.getByText("Sorteo limpio")).toHaveCount(2);
  await expect(card.getByRole("link", { name: "Compartir" }).first()).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\?text=.*Ruleta/,
  );
});
