import { expect, test, type Page } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

async function addPlace(page: Page, name: string) {
  await page.getByRole("link", { name: /Añadir (lugar|otro sitio)/ }).click();
  await page.getByLabel("Nombre").fill(name);
  await page.getByRole("button", { name: "Guardar lugar" }).click();
  await expect(
    page.getByRole("region", { name: "Lugar oficial" }).getByRole("heading", { name }),
  ).toBeVisible();
}

/**
 * Flujo crítico del MVP (PLAN.md §9, H9): crear plan → invitar → responder sin
 * cuenta → cambiar el lugar → aviso. Con la ficha en directo en los dos lados.
 */
test("crear → invitar → responder sin cuenta → cambiar lugar → aviso en directo", async ({
  page,
  browser,
}) => {
  const title = `Crítico ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Mañana", exact: true }).click();
  await page.getByLabel(/Hora/).fill("21:00");
  await page.getByLabel("Añadir por nombre").fill("Rocío");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await addPlace(page, "Bar Uno");
  const planUrl = page.url().replace(/\?.*$/, "");

  // Enlace personal de Rocío.
  await page.goto(`${planUrl}?invitar=1`);
  const inviteHref = await page
    .getByRole("link", { name: "Enviar invitación a Rocío por WhatsApp" })
    .getAttribute("href");
  const text = decodeURIComponent(new URL(inviteHref!).searchParams.get("text") ?? "");
  const invitePath = text.match(/\/i\/[A-Za-z0-9_-]+/)![0];

  // Rocío responde sin cuenta en otro navegador.
  const guest = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const rocio = await guest.newPage();
  await rocio.goto(invitePath);
  await expect(rocio.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await rocio.getByRole("button", { name: "Voy", exact: true }).click();
  await expect(rocio).toHaveURL(/\/plan\/[0-9a-f-]{36}\?respondido=1$/);

  // La ficha del organizador se actualiza sola (Realtime), sin recargar.
  await expect(page.getByRole("region", { name: /^Van/ }).getByText("Rocío")).toBeVisible({
    timeout: 15_000,
  });

  // El organizador cambia el sitio y Rocío lo ve en directo, con el aviso en el historial.
  await page.goto(planUrl);
  await page.getByRole("link", { name: /Añadir (lugar|otro sitio)/ }).click();
  await page.getByLabel("Nombre").fill("Bar Dos");
  await page.getByRole("button", { name: "Guardar lugar" }).click();
  await page.getByRole("button", { name: "Hacer oficial" }).click();
  await expect(
    page.getByRole("region", { name: "Lugar oficial" }).getByRole("heading", { name: "Bar Dos" }),
  ).toBeVisible();
  await expect(
    rocio.getByRole("region", { name: "Lugar oficial" }).getByRole("heading", { name: "Bar Dos" }),
  ).toBeVisible({ timeout: 15_000 });
  await rocio.getByText(/^Historial/).click();
  await expect(rocio.getByText(/ha cambiado el sitio: ahora es en Bar Dos/)).toBeVisible();

  await guest.close();
});
