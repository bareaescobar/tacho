import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("amigos con teléfono, cuadrilla con ellos y «Me apetece…» a gente suelta", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const id = uid();
  const friend = `Rocío ${id}`;
  // Teléfono distinto en cada ejecución (los contactos se emparejan por teléfono).
  const digits = String(Math.floor(10_000_000 + Math.random() * 89_999_999));
  const phone = `6${digits}`;

  // 1) Añadir por nombre con teléfono.
  await page.goto("/nuevo");
  await page.getByLabel("Qué").fill(`Cañita ${id}`);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByLabel("Añadir por nombre").fill(friend);
  await page.getByLabel("Teléfono (opcional)").fill("6001");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await expect(page.locator("#guest-phone-error")).toContainText("no parece válido");
  await page.getByLabel("Teléfono (opcional)").fill(phone);
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  const added = page.getByRole("list", { name: "Invitados añadidos" });
  await expect(added).toContainText(friend);
  await expect(added.getByLabel("con teléfono")).toBeVisible();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);

  // 2) Cuadrilla con ella dentro.
  const crew = `Barrio ${id}`;
  await page.goto("/personas");
  const details = page.locator("details", { hasText: "Nueva cuadrilla" });
  if ((await details.getAttribute("open")) === null) await details.locator("summary").click();
  await page.getByLabel("Nombre de la cuadrilla").fill(crew);
  await details.getByRole("button", { name: new RegExp(friend) }).click();
  await page.getByRole("button", { name: "Crear cuadrilla (2)" }).click();
  await expect(page.getByRole("heading", { level: 1, name: new RegExp(crew) })).toBeVisible({
    timeout: 15_000,
  });
  const row = page.getByRole("listitem").filter({ hasText: friend });
  await expect(row).toContainText("Sin cuenta todavía");
  await expect(page.getByText("2 personas")).toBeVisible();

  // Nuevo plan con la cuadrilla: ella llega ya como invitada, con teléfono.
  await page.getByRole("link", { name: `Nuevo plan con ${crew}` }).click();
  await page.getByLabel("Qué").fill(`Partido ${id}`);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("list", { name: "Invitados añadidos" })).toContainText(friend);
  // Ya viene con la cuadrilla: no se puede invitar otra vez.
  await page.getByLabel("Añadir por nombre").fill(friend.toUpperCase());
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "ya está invitado" })).toContainText(
    `viene con ${crew}`,
  );
  await expect(
    page.getByRole("list", { name: "Invitados añadidos" }).getByRole("listitem"),
  ).toHaveCount(1);
  await expect(page.getByRole("button", { name: `Quitar a ${friend}` })).toHaveCount(0);

  // 3) «Me apetece…» solo para ella (sin cuadrilla): ofrece avisarla por WhatsApp.
  await page.goto("/me-apetece");
  await page.getByRole("button", { name: new RegExp(friend) }).click();
  await page.getByRole("button", { name: "Lanzar", exact: true }).click();
  await page.waitForURL(/\/me-apetece\/[0-9a-f-]{36}\?nuevo=1&avisar=/, { timeout: 15_000 });
  await expect(page.getByText("👋 Para tu gente")).toBeVisible();
  await expect(page.getByRole("link", { name: `Avisar a ${friend} por WhatsApp` })).toHaveAttribute(
    "href",
    new RegExp(`^https://wa\\.me/34${phone}\\?text=.*%2Fme-apetece%2F`),
  );
  await page.getByRole("button", { name: "Cancelar" }).click();

  // Limpieza: quitarla y salir de la cuadrilla.
  await page.goto("/personas");
  await page.getByRole("link", { name: new RegExp(crew) }).click();
  await page.getByRole("button", { name: `Quitar a ${friend}` }).click();
  await page.getByRole("button", { name: "Quitar", exact: true }).click();
  await expect(page.getByText("Sin cuenta todavía")).toHaveCount(0, { timeout: 15_000 });
  await page.getByRole("button", { name: "Salir de la cuadrilla" }).click();
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await page.waitForURL(/\/personas$/, { timeout: 15_000 });
});
