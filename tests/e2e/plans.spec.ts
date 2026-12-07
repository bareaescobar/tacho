import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test.describe("planes", () => {
  test("modo rápido: crear, ver la ficha, responder y verlo en Inicio", async ({ page }) => {
    const title = `Cena e2e ${uid()}`;
    await page.goto("/nuevo?modo=rapido");

    await page.getByRole("button", { name: "Comida o cena" }).click();
    await page.getByLabel("Qué").fill(title);
    await page.getByRole("button", { name: "Mañana", exact: true }).click();
    await page.getByLabel(/Hora/).fill("21:00");
    await page.getByLabel("Añadir por nombre").fill("Ana");
    await page.getByRole("button", { name: "Añadir", exact: true }).click();
    await expect(page.getByRole("button", { name: "Quitar a Ana" })).toBeVisible();
    await page.getByRole("button", { name: "Crear plan" }).click();

    await expect(page).toHaveURL(/\/plan\/[0-9a-f-]{36}\?nuevo=1$/);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText("Mañana · 21:00")).toBeVisible();
    await expect(page.getByText("Confirmado")).toBeVisible();

    const going = page.getByRole("region", { name: /^Van/ });
    await expect(going.getByText("Prueba E2E")).toBeVisible();
    await expect(
      page.getByRole("region", { name: /^Sin responder/ }).getByText("Ana"),
    ).toBeVisible();

    // El organizador empieza en "Voy"; pasar a "Quizá" con el plan confirmado es una caída.
    await expect(page.getByRole("button", { name: "Voy", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByRole("button", { name: "Quizá" }).click();
    await expect(page.getByRole("button", { name: "Quizá" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator("main [role=status]").last()).not.toBeEmpty();

    await page.reload();
    await expect(page.getByRole("button", { name: "Quizá" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByText("Historial").click();
    await expect(page.getByText("Prueba E2E se ha caído del plan")).toBeVisible();

    await page.goto("/");
    await expect(page.getByRole("link", { name: new RegExp(title) })).toBeVisible();
  });

  test("con Tacho: una pregunta por pantalla", async ({ page }) => {
    await page.goto("/nuevo?modo=tacho");
    await page.getByRole("button", { name: "Rápido" }).click();
    await page.getByRole("button", { name: "Cañas" }).click();
    await page.getByRole("button", { name: "Aún no sé" }).click();
    await page.getByRole("button", { name: "Ya invitaré luego" }).click();
    await expect(page.getByText("🍺 Cañas")).toBeVisible();
    await page.getByRole("button", { name: "Crear plan" }).click();

    await expect(page).toHaveURL(/\/plan\/[0-9a-f-]{36}\?nuevo=1$/);
    await expect(page.getByRole("heading", { level: 1, name: "Cañas" })).toBeVisible();
    await expect(page.locator("header").getByText("Fecha por decidir").first()).toBeVisible();
    await expect(page.locator('img[data-pose="celebra"]')).toBeVisible();
  });

  test("ninguna pantalla desborda en horizontal", async ({ page }) => {
    await page.goto("/");
    const firstPlan = await page.locator('a[href^="/plan/"]').first().getAttribute("href");
    for (const path of [
      "/",
      "/nuevo?modo=rapido",
      "/nuevo?modo=tacho",
      "/perfil",
      ...(firstPlan ? [firstPlan] : []),
    ]) {
      await page.goto(path);
      const [scroll, width] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scroll, path).toBeLessThanOrEqual(width);
    }
  });

  test("el título es obligatorio", async ({ page }) => {
    await page.goto("/nuevo?modo=rapido");
    await page.getByRole("button", { name: "Crear plan" }).click();
    await expect(page.locator("#create-error")).toHaveText("Ponle un título al plan.");
  });

  test("un plan al que no tienes acceso", async ({ page }) => {
    await page.goto("/plan/00000000-0000-0000-0000-000000000000");
    await expect(page.getByRole("link", { name: "Ir al inicio" })).toBeVisible();
    await page.goto("/plan/no-es-un-id");
    await expect(page.getByRole("link", { name: "Ir al inicio" })).toBeVisible();
  });
});
