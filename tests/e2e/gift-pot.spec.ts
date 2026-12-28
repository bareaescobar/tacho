import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("bote regalo: la persona del cumple no lo ve", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const title = `Cumple de Edu ${uid()}`;
  await page.goto("/nuevo");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Cumpleaños" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  for (const n of ["Edu", "Ana"]) {
    await page.getByLabel("Añadir por nombre").fill(n);
    await page.getByRole("button", { name: "Añadir", exact: true }).click();
  }
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  const planUrl = page.url().replace(/\?.*$/, "");

  await page.getByRole("link", { name: "Invitar a la gente" }).click();
  const message = page.getByLabel("Mensaje para el grupo o cualquier chat");
  const shareUrl = (await message.inputValue()).match(/https?:\/\/\S+\/p\/[A-Za-z0-9_-]+/)![0];
  await page.goto(planUrl);

  // Montar el bote: es para Edu, 15 € por cabeza.
  const card = page.getByRole("region", { name: "Bote regalo" });
  await expect(card).toBeVisible();
  const form = card.getByRole("form", { name: "Montar el bote" });
  await form.getByLabel("¿De quién es el cumple?").selectOption({ label: "Edu" });
  await form.getByLabel("Regalo").fill("Unas zapatillas");
  await form.getByLabel("Por persona (€)").fill("15");
  await form.getByRole("button", { name: "Guardar bote" }).click();
  await expect(card.getByText("🤫 Edu no ve esto")).toBeVisible();
  await expect(card.getByText("0 de 2 han puesto")).toBeVisible();
  await card.getByRole("button", { name: "Tú: pendiente" }).click();
  await expect(card.getByText("1 de 2 han puesto")).toBeVisible();
  await expect(card.getByText("15,00 € / 30,00 €")).toBeVisible();

  // Edu entra por el enlace: no ve el bote.
  const ctx = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const edu = await ctx.newPage();
  await edu.goto(shareUrl.replace(/^https?:\/\/[^/]+/, ""));
  await edu.getByRole("button", { name: "Edu", exact: true }).click();
  await edu.getByRole("button", { name: "Voy", exact: true }).click();
  await expect(edu).toHaveURL(/\/plan\/[0-9a-f-]{36}\?respondido=1$/);
  await expect(edu.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(edu.getByRole("region", { name: "Bote regalo" })).toHaveCount(0);
  await expect(edu.getByText("Unas zapatillas")).toHaveCount(0);
  await ctx.close();
});

test("lista de deseos en Perfil", async ({ page }) => {
  await page.goto("/perfil");
  const text = `Un libro ${uid()}`;
  await page.getByLabel("Mi lista de deseos").fill(text);
  await page.getByRole("button", { name: "Guardar lista" }).click();
  await expect(page.locator("[data-sonner-toast]").first()).toBeVisible();
  await page.reload();
  // Los tres dispositivos comparten cuenta: basta con que quede una lista guardada.
  await expect(page.getByLabel("Mi lista de deseos")).toHaveValue(/^Un libro /);
});
