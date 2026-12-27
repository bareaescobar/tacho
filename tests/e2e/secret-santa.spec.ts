import { expect, test, type Browser } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

async function respondAsGuest(browser: Browser, shareUrl: string, name: string) {
  const ctx = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const page = await ctx.newPage();
  await page.goto(shareUrl);
  await page.getByRole("button", { name, exact: true }).click();
  await page.getByRole("button", { name: "Voy", exact: true }).click();
  await expect(page).toHaveURL(/\/plan\/[0-9a-f-]{36}\?respondido=1$/);
  return { ctx, page };
}

test("amigo invisible: lista de deseos, parejas, sorteo secreto", async ({ page, browser }) => {
  test.setTimeout(120_000);
  const title = `Reyes ${uid()}`;
  await page.goto("/nuevo");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Amigo invisible" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  for (const n of ["Ana", "Luis"]) {
    await page.getByLabel("Añadir por nombre").fill(n);
    await page.getByRole("button", { name: "Añadir", exact: true }).click();
  }
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  const planUrl = page.url().replace(/\?.*$/, "");

  const card = page.getByRole("region", { name: "Amigo invisible" });
  await expect(card).toBeVisible();
  // Sin cuenta todavía: no entran hasta abrir su enlace.
  await expect(card.getByText(/Sin cuenta todavía \(Ana, Luis\)/)).toBeVisible();
  await expect(card.getByRole("button", { name: "Sortear" })).toBeDisabled();

  // Mensaje de WhatsApp con el enlace general del plan.
  const share = await card.getByRole("link", { name: "Avisar por WhatsApp" }).getAttribute("href");
  const shareUrl = decodeURIComponent(share!).match(/https?:\/\/\S+\/p\/[A-Za-z0-9_-]+/)![0];

  const ana = await respondAsGuest(browser, shareUrl.replace(/^https?:\/\/[^/]+/, ""), "Ana");
  const luis = await respondAsGuest(browser, shareUrl.replace(/^https?:\/\/[^/]+/, ""), "Luis");

  // Ana escribe su lista de deseos.
  const anaCard = ana.page.getByRole("region", { name: "Amigo invisible" });
  await anaCard.getByLabel("Mi lista de deseos").fill("Un libro de cocina");
  await anaCard.getByRole("button", { name: "Guardar lista" }).click();
  await expect(ana.page.getByText("Lista de deseos guardada")).toBeVisible();

  // Organizador: presupuesto, y una pareja prohibida que hace imposible el sorteo con 3.
  await page.goto(planUrl);
  await expect(
    card.getByRole("list", { name: "Personas en el sorteo" }).getByRole("listitem"),
  ).toHaveCount(3);
  await card.getByLabel("Presupuesto (€)").fill("20");
  await card.getByRole("button", { name: "Guardar presupuesto y fecha" }).click();
  await expect(card.getByText(/20,00\s€/)).toBeVisible();
  await card.getByLabel("Primera persona").selectOption({ label: "Ana" });
  await card.getByLabel("Segunda persona").selectOption({ label: "Luis" });
  await card.getByRole("button", { name: "Añadir pareja" }).click();
  const pair = card.getByText(/^(Ana ↔ Luis|Luis ↔ Ana)$/);
  await expect(pair).toBeVisible();
  await expect(card.getByText(/no sale ningún reparto/)).toBeVisible();
  await card.getByRole("button", { name: /^Quitar pareja (Ana y Luis|Luis y Ana)$/ }).click();
  await expect(pair).toHaveCount(0);

  await card.getByRole("button", { name: "Sortear" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Sortear" }).click();
  await card.getByRole("button", { name: /Descubrir a quién le regalo/ }).click();
  await expect(card.getByTestId("santa-receiver")).toHaveText(/^(Ana|Luis)$/);
  // El organizador solo ve lo suyo: nada del resto del reparto.
  await expect(card.getByTestId("santa-receiver")).toHaveCount(1);

  // A quien le toque Ana, ve su lista de deseos.
  for (const g of [luis, ana]) {
    await g.page.reload();
    const c = g.page.getByRole("region", { name: "Amigo invisible" });
    await c.getByRole("button", { name: /Descubrir a quién le regalo/ }).click();
    const receiver = await c.getByTestId("santa-receiver").innerText();
    expect(receiver).not.toBe(g === ana ? "Ana" : "Luis");
    if (receiver === "Ana") await expect(c.getByText("Un libro de cocina")).toBeVisible();
  }
  await ana.ctx.close();
  await luis.ctx.close();
});
