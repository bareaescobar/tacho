import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("ficha de persona: planes juntos, frecuencia y nuevo plan con ella", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const name = `Marta ${uid()}`;
  const title = `Cena ficha ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByRole("button", { name: "Comida o cena" }).click();
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Mañana", exact: true }).click();
  await page.getByLabel(/Hora/).fill("21:00");
  await page.getByLabel("Añadir por nombre").fill(name);
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await page.getByRole("link", { name: "Invitar a la gente" }).click();
  const message = page.getByLabel("Mensaje para el grupo o cualquier chat");
  const sharePath = new URL(
    (await message.inputValue()).match(/https?:\/\/\S+\/p\/[A-Za-z0-9_-]+/)![0],
  ).pathname;

  // Marta responde con su enlace: ya es alguien con quien quedo.
  const guest = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const gp = await guest.newPage();
  await gp.goto(sharePath);
  await gp.getByRole("button", { name }).click();
  await gp.getByRole("button", { name: "Voy", exact: true }).click();
  await expect(gp).toHaveURL(/\/plan\//, { timeout: 15_000 });
  await guest.close();

  await page.goto("/personas");
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  await expect(page.getByText(`Ficha privada: ${name} no la ve.`)).toBeVisible();
  await expect(page.getByText("Próximo:")).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();

  // Frecuencia deseada (privada).
  await page.getByRole("button", { name: "cada 2 semanas" }).click();
  await expect(page.getByRole("button", { name: "cada 2 semanas" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.waitForTimeout(1000);
  await page.reload();
  await expect(page.getByRole("button", { name: "cada 2 semanas" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Sin objetivo" }).click();
  await expect(page.getByRole("button", { name: "Sin objetivo" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Nuevo plan con ella: llega ya elegida.
  await page.getByRole("link", { name: `Nuevo plan con ${name}` }).click();
  await page.waitForURL(/\/nuevo\?con=/);
  await expect(page.getByRole("heading", { level: 1, name: "Nuevo plan" })).toBeVisible();
  await page.getByLabel("Qué").fill(`Café con ${name}`);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByRole("button", { name })).toHaveAttribute("aria-pressed", "true");
});
