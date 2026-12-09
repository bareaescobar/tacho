import { expect, test, type Browser } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

async function guestAnswers(browser: Browser, path: string, who: string, isNew = false) {
  const ctx = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const page = await ctx.newPage();
  await page.goto(path);
  if (isNew) {
    await page.getByRole("button", { name: "Soy nuevo" }).click();
    await page.getByLabel("Tu nombre").fill(who);
  } else {
    await page.getByRole("button", { name: who }).click();
  }
  await page.getByRole("button", { name: "Voy", exact: true }).click();
  await expect(page).toHaveURL(/\/plan\/[0-9a-f-]{36}/, { timeout: 15_000 });
  return { ctx, page };
}

test("deporte: plazas, suplentes y hueco libre", async ({ page, browser }) => {
  test.setTimeout(90_000);
  const title = `Tenis ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByRole("button", { name: "Partido" }).click();
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Tenis · 2" }).click();
  await page.getByLabel("Añadir por nombre").fill("Ana");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  await expect(page.getByLabel("Plazas: 1/2 · falta uno")).toBeVisible();
  await expect(page.getByRole("link", { name: "Avisar por WhatsApp: falta uno" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\?text=.*Falta%20uno/,
  );

  await page.getByRole("link", { name: "Invitar a la gente" }).click();
  const message = page.getByLabel("Mensaje para el grupo o cualquier chat");
  const shareUrl = (await message.inputValue()).match(/https?:\/\/\S+\/p\/[A-Za-z0-9_-]+/)![0];
  const sharePath = new URL(shareUrl).pathname;

  // Ana completa el cupo; Luis entra de suplente.
  const ana = await guestAnswers(browser, sharePath, "Ana");
  await expect(ana.page.getByLabel("Plazas: 2/2 · completo")).toBeVisible();
  const luis = await guestAnswers(browser, sharePath, "Luis", true);
  await expect(luis.page.getByText("Estás de suplente (n.º 1)")).toBeVisible();
  await expect(
    luis.page.getByRole("region", { name: /^Suplentes/ }).getByText("Luis"),
  ).toBeVisible();

  // Ana se cae: Luis sube solo.
  await ana.page.getByRole("button", { name: "No voy" }).click();
  await expect(ana.page.getByRole("status").first()).not.toBeEmpty({ timeout: 15_000 });
  await page.reload();
  await expect(page.getByLabel("Plazas: 2/2 · completo")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("region", { name: /^Suplentes/ })).toHaveCount(0);
  await expect(page.getByText("Hay hueco: Luis sube de suplente a titular")).toBeAttached();

  // Cambiar plazas: con 3, falta uno otra vez.
  await page.getByRole("button", { name: "Cambiar plazas" }).click();
  await page.getByLabel("Plazas", { exact: true }).fill("3");
  await page.getByRole("button", { name: "Guardar plazas" }).click();
  await expect(page.getByLabel("Plazas: 2/3 · falta uno")).toBeVisible({ timeout: 15_000 });

  await ana.ctx.close();
  await luis.ctx.close();
});
