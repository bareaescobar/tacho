import { expect, test, type Page } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

async function createPlan(page: Page, title: string, opts: { noDate?: boolean } = {}) {
  await page.goto("/nuevo?modo=rapido");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  if (opts.noDate) await page.getByRole("button", { name: "Aún no sé" }).click();
  await page.getByLabel("Añadir por nombre").fill("Ana");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

test("votar fecha y fijar la mejor", async ({ page }) => {
  const title = `Cena voto ${uid()}`;
  await createPlan(page, title, { noDate: true });
  await page.getByRole("link", { name: "Que voten la fecha" }).click();

  await page.getByLabel("Fecha 1", { exact: true }).fill("2027-03-06");
  await page.getByLabel("Hora 1 (opcional)").fill("21:00");
  await page.getByLabel("Fecha 2", { exact: true }).fill("2027-03-07");
  await page.getByLabel("Hora 2 (opcional)").fill("14:00");
  await page.getByRole("button", { name: "Abrir votación" }).click();

  const poll = page.getByRole("article", { name: "¿Qué día os viene bien?" });
  await expect(poll).toBeVisible();
  await expect(page.getByText("Votando").first()).toBeVisible();
  await expect(poll.getByText("Faltan por votar: Prueba E2E, Ana")).toBeVisible();

  const first = poll.getByRole("group", { name: "Tu voto para Sábado 6 mar 2027 · 21:00" });
  const second = poll.getByRole("group", { name: "Tu voto para Domingo 7 mar 2027 · 14:00" });
  await first.getByRole("button", { name: "Sí" }).click();
  await expect(first.getByRole("button", { name: "Sí" })).toHaveAttribute("aria-pressed", "true");
  await second.getByRole("button", { name: "No" }).click();
  await expect(poll.getByText("La mejor")).toHaveCount(1);
  await expect(poll.getByText("1 de 2 han votado")).toBeVisible();

  await poll
    .getByRole("listitem")
    .filter({ hasText: "La mejor" })
    .getByRole("button", { name: "Fijar esta fecha" })
    .click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Fijar esta fecha" }).click();
  await expect(page.getByText("Sábado 6 mar 2027 · 21:00", { exact: true })).toBeVisible();
  await expect(page.getByText("Confirmado").first()).toBeVisible();
  await expect(poll.getByText(/Cerrada · Ganó: Sábado 6 mar 2027/)).toBeVisible();
});

test("votación de sitio y votación libre", async ({ page }) => {
  const title = `Tapas voto ${uid()}`;
  await createPlan(page, title);

  for (const [name, official] of [
    ["Bar Uno", true],
    ["Bar Dos", false],
  ] as const) {
    await page.getByRole("link", { name: /Añadir (lugar|otro sitio)/ }).click();
    await page.getByLabel("Nombre").fill(name);
    if (!official) await page.getByLabel("Es el lugar oficial del plan").uncheck();
    await page.getByRole("button", { name: "Guardar lugar" }).click();
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  }

  await page.getByRole("link", { name: "Votar sitio" }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(2);
  await page.getByRole("button", { name: "Abrir votación" }).click();
  const placePoll = page.getByRole("article", { name: "¿Dónde quedamos?" });
  await placePoll
    .getByRole("group", { name: "Tu voto para Bar Dos" })
    .getByRole("button", { name: "Sí" })
    .click();
  await expect(placePoll.getByText("La mejor")).toBeVisible();
  await placePoll
    .getByRole("listitem")
    .filter({ hasText: "La mejor" })
    .getByRole("button", { name: "Elegir este sitio" })
    .click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Elegir este sitio" }).click();
  await expect(
    page.getByRole("region", { name: "Lugar oficial" }).getByRole("heading", { name: "Bar Dos" }),
  ).toBeVisible();

  // Votación libre: abrir, votar y borrar.
  await page.getByRole("link", { name: "Añadir al plan" }).click();
  await page
    .getByRole("dialog", { name: "Añadir al plan" })
    .getByRole("link", { name: "Crear votación" })
    .click();
  await page.getByLabel(/Pregunta/).fill("¿Pizza o sushi?");
  await page.getByLabel("Opción 1", { exact: true }).fill("Pizza");
  await page.getByLabel("Opción 2", { exact: true }).fill("Sushi");
  await page.getByRole("button", { name: "Abrir votación" }).click();
  const generic = page.getByRole("article", { name: "¿Pizza o sushi?" });
  await generic
    .getByRole("group", { name: "Tu voto para Sushi" })
    .getByRole("button", { name: "Si hace falta" })
    .click();
  await expect(generic.getByRole("list", { name: "Votos de Sushi" })).toContainText("Prueba E2E");
  await generic.getByRole("button", { name: "Borrar votación" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Borrar" }).click();
  await expect(generic).toHaveCount(0);
});
