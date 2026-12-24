import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

/** Fecha "yyyy-MM-dd" dentro de N días en Madrid. */
function inDays(n: number): string {
  const d = new Date(Date.now() + n * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(d);
}

test("calendario: el plan sale en su día y «Plan este día» trae la fecha", async ({ page }) => {
  const title = `Cumple ${uid()}`;
  const day = inDays(9);
  await page.goto(`/nuevo?fecha=${day}`);
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  // La fecha llega ya elegida desde el calendario.
  await expect(page.getByRole("button", { name: "Elegir fecha" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByLabel("Fecha")).toHaveValue(day);
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  // En Planes, la pestaña Calendario se queda elegida.
  await page.goto("/?vista=lista");
  await page.getByRole("radio", { name: "Calendario" }).click();
  await expect(page).toHaveURL(/vista=calendario/);
  await page.goto("/");
  await expect(page.getByRole("radio", { name: "Calendario" })).toHaveAttribute(
    "aria-checked",
    "true",
  );
  if (!day.startsWith(inDays(0).slice(0, 7))) {
    await page.getByRole("link", { name: "Mes siguiente" }).click();
  }
  await page.locator(`[data-day="${day}"]`).first().click();
  await expect(page).toHaveURL(new RegExp(`dia=${day}`));
  await expect(page.getByRole("link", { name: "Plan este día" })).toHaveAttribute(
    "href",
    `/nuevo?fecha=${day}`,
  );
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
});

test("editar: atrás arriba, guardar abajo y aviso de guardado", async ({ page }, testInfo) => {
  const title = `Aviso ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  if (testInfo.project.name !== "desktop-1280") {
    // En los formularios la barra inferior se oculta.
    await expect(page.getByRole("navigation", { name: "Navegación principal" })).toBeHidden();
  }
  await expect(page.getByRole("link", { name: "Volver a Planes" })).toBeVisible();
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  const fullUrl = page.url();
  const planUrl = fullUrl.replace(/\?.*$/, "");
  // Editar abre una hoja sobre la ficha; Escape la cierra sin cambiar nada.
  await page.getByRole("link", { name: "Cambiar cuándo" }).click();
  const sheet = page.getByRole("dialog", { name: "Editar plan" });
  await expect(sheet).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(fullUrl);

  await page.getByRole("link", { name: "Editar", exact: true }).click();
  await expect(sheet).toBeVisible();
  await expect(sheet.getByTestId("tacho-tip")).toBeVisible();
  await sheet.getByLabel("Título").fill(`${title} bis`);
  await sheet.getByRole("button", { name: "Guardar cambios" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("heading", { level: 1, name: `${title} bis` })).toBeVisible();
  await expect(page.locator("[data-sonner-toast]")).toBeVisible();
  // El aviso no se repite al recargar: se limpia de la URL.
  await expect(page).not.toHaveURL(/hecho=/);

  // Con el enlace directo, la edición es una página completa.
  await page.goto(`${planUrl}/editar`);
  await expect(page.getByRole("heading", { level: 1, name: "Editar plan" })).toBeVisible();
  await page.getByRole("link", { name: "Volver al plan" }).click();
  await page.getByRole("link", { name: "Volver a mis planes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Planes" })).toBeVisible();
});

test("invitados recordados y editar el recuerdo de un plan terminado", async ({ page }) => {
  const title = `Recuerdo ${uid()}`;
  const guest = `Remedios ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Hoy", exact: true }).click();
  await page.getByLabel(/Hora/).fill("00:00");
  await page.getByLabel("Añadir por nombre").fill(guest);
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  // En otro plan, el invitado sale para elegirlo de un toque.
  await page.goto("/nuevo?modo=rapido");
  await page.getByLabel("Qué").fill(`Otro ${title}`);
  await page.getByRole("button", { name: "Siguiente" }).click();
  const chip = page.getByRole("button", { name: guest, exact: true });
  await expect(chip).toHaveAttribute("aria-pressed", "false");
  await chip.click();
  await expect(chip).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("list", { name: "Invitados añadidos" })).toContainText(guest);

  // Terminar el primer plan y corregir el recuerdo.
  await page.goto("/");
  await page
    .getByRole("link", { name: new RegExp(title) })
    .first()
    .click();
  await page.getByRole("button", { name: "Dar por terminado" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Dar por terminado" }).click();
  await expect(page.getByRole("region", { name: "¿Qué tal fue?" })).toBeVisible({
    timeout: 15_000,
  });

  await page.getByRole("link", { name: "Editar recuerdo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Editar recuerdo" })).toBeVisible();
  await page.getByLabel("Título").fill(`${title} (en la playa)`);
  await page.getByLabel("Sitio").fill("Chiringuito El Puerto");
  const remedios = page.getByRole("checkbox", { name: guest });
  await expect(remedios).toHaveAttribute("aria-checked", "false");
  await remedios.click();
  await page.getByRole("button", { name: "Vino alguien más" }).click();
  await page.getByLabel("Añadir por nombre").fill("Manolo");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Guardar recuerdo" }).click();

  await expect(
    page.getByRole("heading", { level: 1, name: `${title} (en la playa)` }),
  ).toBeVisible({ timeout: 15_000 });
  await expect(page.locator("[data-sonner-toast]")).toBeVisible();
  await expect(page.getByText("Chiringuito El Puerto").first()).toBeVisible();
  await expect(page.getByText("ha corregido el recuerdo").first()).toBeAttached();
  await expect(page.getByText("Manolo").first()).toBeVisible();
});
