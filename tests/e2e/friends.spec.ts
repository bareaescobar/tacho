import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

async function planWithGuest(page: import("@playwright/test").Page, guest: string) {
  const title = `Amigos ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByLabel("Añadir por nombre").fill(guest);
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  return title;
}

test("amigos: quien añades a un plan sale en Amigos y se edita, fusiona y borra", async ({
  page,
}) => {
  test.setTimeout(90_000);
  const id = uid();
  const name = `Rocío ${id}`;
  const title = await planWithGuest(page, name);

  // Sale sola en Amigos, sin WhatsApp.
  await page.goto("/personas");
  const friends = page.getByRole("list", { name: "Amigos" });
  await expect(friends.getByRole("link", { name: new RegExp(name) })).toContainText("Sin WhatsApp");
  await friends.getByRole("link", { name: new RegExp(name) }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  // Le pongo su WhatsApp.
  await page.getByLabel(/WhatsApp/).fill("600 11 22 33");
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.locator("[data-sonner-toast]")).toBeVisible();
  await expect(page.getByLabel(/WhatsApp/)).toHaveValue("+34600112233");

  // Un repetido creado a mano, y lo fusiono.
  await page.goto("/personas/contacto/nuevo");
  await page.getByLabel("Nombre").fill(`rocio ${id}`);
  await page.getByRole("button", { name: "Guardar", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: `rocio ${id}` })).toBeVisible();
  await page
    .getByRole("region", { name: "Es la misma persona que…" })
    .getByRole("button", { name: new RegExp(name) })
    .click();
  await page.getByRole("button", { name: "Fusionar" }).click();
  await expect(page.getByRole("heading", { level: 1, name: `rocio ${id}` })).toBeVisible();
  await expect(page.getByLabel(/WhatsApp/)).toHaveValue("+34600112233");
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  // Y lo quito.
  await page.getByRole("button", { name: "Quitar de Amigos" }).click();
  await page.getByRole("button", { name: "Quitar", exact: true }).click();
  await expect(page).toHaveURL(/\/personas(\?|$)/);
  await expect(page.getByRole("link", { name: new RegExp(`ocio ${id}`) })).toHaveCount(0);
});

test("modo pruebas: WhatsApp no se abre con números no permitidos", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-1280", "Cambia un ajuste del usuario compartido");
  test.setTimeout(90_000);
  await page.goto("/perfil#pruebas");
  await page.getByLabel("Activar modo pruebas").check();
  await page.getByLabel("Número permitido 1").fill("+34 600 00 00 01");
  await page.getByRole("button", { name: "Guardar", exact: true }).last().click();
  await expect(page.getByTestId("wa-test-banner")).toBeVisible();

  try {
    await planWithGuest(page, `Pepa ${uid()}`);
    await page.getByRole("link", { name: "Invitar a la gente" }).click();
    const popup = page.waitForEvent("popup", { timeout: 2_000 }).catch(() => null);
    await page.locator('a[href^="https://wa.me/?text="]').first().click();
    await expect(page.getByRole("alertdialog", { name: "Mensaje no enviado" })).toBeVisible();
    await expect(page.getByTestId("wa-test-message")).toContainText("/p/");
    expect(await popup).toBeNull();
    await page.getByRole("button", { name: "Cerrar" }).click();
  } finally {
    await page.goto("/perfil#pruebas");
    await page.getByLabel("Activar modo pruebas").uncheck();
    await page.getByRole("button", { name: "Guardar", exact: true }).last().click();
    await expect(page.getByTestId("wa-test-banner")).toBeHidden();
  }
});
