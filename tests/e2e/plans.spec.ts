import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test.describe("planes", () => {
  test("modo rápido: crear, ver la ficha, responder y verlo en Inicio", async ({ page }) => {
    const title = `Cena e2e ${uid()}`;
    await page.goto("/nuevo?modo=rapido");

    await page.getByRole("button", { name: "Comida o cena" }).click();
    await page.getByLabel("Qué").fill(title);
    await page.getByRole("button", { name: "Siguiente" }).click();
    await page.getByRole("button", { name: "Mañana", exact: true }).click();
    await page.getByLabel(/Hora/).fill("21:00");
    await page.getByLabel("Añadir por nombre").fill("Ana");
    await page.getByRole("button", { name: "Añadir", exact: true }).click();
    await expect(page.getByRole("button", { name: "Quitar a Ana" })).toBeVisible();
    await page.getByRole("button", { name: "Crear plan" }).click();
    await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);

    await expect(page).toHaveURL(/\/plan\/[0-9a-f-]{36}\?nuevo=1$/);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.getByText("Mañana · 21:00", { exact: true })).toBeVisible();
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

  test("crear en dos pasos: el título sube arriba y el emoji se adivina", async ({ page }) => {
    const title = `Cañas con Tati ${Math.random().toString(36).slice(2, 7)}`;
    await page.goto("/nuevo");
    await expect(page.getByRole("heading", { level: 1, name: "Nuevo plan" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Crear ya" })).toBeDisabled();
    await page.getByLabel("Qué").fill(title);
    await page.getByRole("button", { name: "Siguiente" }).click();
    // El título sustituye a «Nuevo plan», con el emoji deducido.
    await expect(page.getByRole("heading", { level: 1, name: `🍺 ${title}` })).toBeVisible();
    await page.getByLabel("Sitio").fill("Bar Las Columnas");
    await page.getByLabel(/Dirección/).fill("Calle Argote de Molina 1, Sevilla");
    await page.getByRole("button", { name: "Cambiar" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Nuevo plan" })).toBeVisible();
    await page.getByRole("button", { name: "Crear ya" }).click();
    await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);

    await expect(page).toHaveURL(/\/plan\/[0-9a-f-]{36}\?nuevo=1$/);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Cuándo" }).getByText("Fecha por decidir"),
    ).toBeVisible();
    await expect(
      page
        .getByRole("region", { name: "Lugar oficial" })
        .getByRole("heading", { name: "Bar Las Columnas" }),
    ).toBeVisible();
    await expect(page.locator('img[data-pose="celebra"]')).toBeVisible();
  });

  test("ninguna pantalla desborda en horizontal", async ({ page }) => {
    await page.goto("/");
    const firstPlan = await page.locator('a[href^="/plan/"]').first().getAttribute("href");
    for (const path of ["/", "/nuevo?modo=rapido", "/perfil", ...(firstPlan ? [firstPlan] : [])]) {
      await page.goto(path);
      const [scroll, width] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scroll, path).toBeLessThanOrEqual(width);
    }
  });

  test("organizador: editar, cancelar, reactivar y eliminar", async ({ page }) => {
    const title = `Pádel e2e ${uid()}`;
    await page.goto("/nuevo?modo=rapido");
    await page.getByLabel("Qué").fill(title);
    await page.getByRole("button", { name: "Siguiente" }).click();
    await page.getByRole("button", { name: "Aún no sé" }).click();
    await page.getByRole("button", { name: "Crear plan" }).click();
    await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    const planUrl = page.url().replace(/\?.*$/, "");

    // Editar: nuevo título y fecha → confirmado y queda en el historial.
    await page.getByRole("link", { name: "Editar plan" }).click();
    await expect(page).toHaveURL(/\/editar$/);
    await page.getByLabel("Título").fill(`${title} editado`);
    await page.getByRole("button", { name: "Mañana", exact: true }).click();
    await page.getByLabel(/Hora/).fill("19:30");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    // El aviso «guardado» se quita de la URL al enseñarse; con carga puede tardar.
    await expect(page).toHaveURL(planUrl, { timeout: 15_000 });
    await expect(page.getByRole("heading", { level: 1, name: `${title} editado` })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Cuándo" }).getByText("Mañana · 19:30"),
    ).toBeVisible();
    await expect(page.locator("header").getByText("Confirmado")).toBeVisible();
    await page.getByText("Historial").click();
    await expect(page.getByText(/ha fijado la fecha: Mañana · 19:30/)).toBeVisible();

    // Cancelar (con confirmación) y reactivar.
    await page.getByRole("button", { name: "Cancelar plan" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Cancelar plan" }).click();
    await expect(page.locator("header").getByText("Cancelado")).toBeVisible();
    await expect(page.locator('img[data-pose="triste"]')).toBeVisible();
    await expect(page.getByRole("group", { name: "¿Vas?" })).toHaveCount(0);
    await page.goto("/");
    await expect(page.getByRole("link", { name: new RegExp(`${title} editado`) })).toContainText(
      "Cancelado",
    );
    await page.goto(planUrl);
    await page.getByRole("button", { name: "Reactivar plan" }).click();
    await expect(page.locator("header").getByText("Confirmado")).toBeVisible();

    // Eliminar (con confirmación).
    await page.getByRole("button", { name: "Eliminar plan" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/\?eliminado=1$/);
    await expect(page.getByRole("link", { name: new RegExp(`${title} editado`) })).toHaveCount(0);
    await page.goto(planUrl);
    await expect(page.getByRole("link", { name: "Ir al inicio" })).toBeVisible();
  });

  test("el título es obligatorio", async ({ page }) => {
    await page.goto("/nuevo");
    await expect(page.getByRole("button", { name: "Siguiente" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Crear ya" })).toBeDisabled();
    await page.getByLabel("Qué").fill("   ");
    await expect(page.getByRole("button", { name: "Siguiente" })).toBeDisabled();
  });

  test("un plan al que no tienes acceso", async ({ page }) => {
    await page.goto("/plan/00000000-0000-0000-0000-000000000000");
    await expect(page.getByRole("link", { name: "Ir al inicio" })).toBeVisible();
    await page.goto("/plan/no-es-un-id");
    await expect(page.getByRole("link", { name: "Ir al inicio" })).toBeVisible();
  });
});
