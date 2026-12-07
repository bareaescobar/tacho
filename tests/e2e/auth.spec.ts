import { expect, test } from "@playwright/test";

test.describe("sin sesión", () => {
  test.use({
    storageState: {
      cookies: [
        {
          name: "tacho_welcomed",
          value: "1",
          domain: "localhost",
          path: "/",
          expires: -1,
          httpOnly: false,
          secure: false,
          sameSite: "Lax",
        },
      ],
      origins: [],
    },
  });

  test("las páginas de la app piden entrar y recuerdan a dónde ibas", async ({ page }) => {
    await page.goto("/diario");
    await expect(page).toHaveURL(/\/entrar\?next=%2Fdiario$/);
    await expect(page.getByRole("img", { name: "Tacho saludando" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Entrar con Google" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Enviarme un enlace" })).toBeVisible();
  });

  test("valida el correo antes de enviar el enlace", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("Correo electrónico").fill("esto-no-es-un-correo");
    await page.getByRole("button", { name: "Enviarme un enlace" }).click();
    await expect(page.locator("#email-error")).toHaveText("Ese correo no parece válido.");
  });

  test("un enlace caducado muestra un error amable", async ({ page }) => {
    await page.goto("/auth/callback?code=no-vale");
    await expect(page).toHaveURL(/\/entrar\?error=link$/);
    await expect(page.locator("main [role=alert]")).toBeVisible();
  });

  test("no se puede redirigir fuera de la web", async ({ page }) => {
    await page.goto("/entrar?next=//evil.example.com");
    const next = await page.locator('input[name="next"]').first().inputValue();
    expect(next).toBe("/");
  });
});

test.describe("con sesión", () => {
  test("/entrar lleva directamente a la app", async ({ page }) => {
    await page.goto("/entrar");
    await expect(page).toHaveURL(/\/$/);
  });

  test("perfil: nombre, teléfono y validación", async ({ page }) => {
    await page.goto("/perfil");
    const name = page.getByLabel("Nombre");
    await expect(name).toHaveValue("Prueba E2E");

    await page.getByLabel(/Teléfono/).fill("123");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.locator("#phone-help")).toHaveText("Ese teléfono no parece válido.");

    await page.getByLabel(/Teléfono/).fill("");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByRole("status").filter({ hasText: /./ }).last()).toBeVisible();
    await expect(page.locator("#phone-help")).not.toHaveText("Ese teléfono no parece válido.");
  });

  test("el nombre aparece en la barra lateral del PC", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1280", "Solo en escritorio");
    await page.goto("/");
    await expect(page.locator("aside").getByText("Prueba E2E")).toBeVisible();
  });
});
