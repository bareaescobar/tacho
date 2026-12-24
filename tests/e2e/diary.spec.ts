import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

// PNG de 64×48 px.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAZElEQVR4nO3PUQkAIBTAwBfHiEY0liH8OITBAtzm7PV1wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY8dgGJouDxWSHk+wAAAABJRU5ErkJggg==",
  "base64",
);

test("fotos, dar por terminado, valoración privada y diario", async ({ page }) => {
  const title = `Cena diario ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  // Hoy a las 00:00: ya ha empezado.
  await page.getByRole("button", { name: "Hoy", exact: true }).click();
  await page.getByLabel(/Hora/).fill("00:00");
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  // Subir una foto (se comprime en el navegador y va al bucket privado).
  // El álbum se empieza desde «Añadir al plan».
  const album = page.getByRole("region", { name: "Fotos" });
  await expect(album).toHaveCount(0);
  await page.getByRole("link", { name: "Añadir al plan" }).click();
  await page
    .getByRole("dialog", { name: "Añadir al plan" })
    .getByRole("link", { name: "Subir fotos" })
    .click();
  await expect(album.getByText("Ninguna todavía")).toBeVisible();
  await album.getByLabel("Elegir fotos").setInputFiles({
    name: "foto.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  await expect(album.getByText("1 foto", { exact: true })).toBeVisible({ timeout: 15_000 });
  await album.getByRole("button", { name: "Ver foto 1 de 1" }).click();
  const viewer = page.getByRole("dialog", { name: "Foto" });
  await expect(viewer.getByRole("img", { name: "Foto 1 del plan" })).toBeVisible();
  await viewer.getByRole("button", { name: "Cerrar" }).click();
  await expect(viewer).toBeHidden();

  // Darlo por terminado.
  await page.getByRole("button", { name: "Dar por terminado" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Dar por terminado" }).click();
  const review = page.getByRole("region", { name: "¿Qué tal fue?" });
  await expect(review).toBeVisible();
  await expect(page.getByText("Terminado").first()).toBeVisible();

  // Valoración privada.
  await review.getByRole("radio", { name: "Genial" }).click();
  await review.getByRole("button", { name: "Risas" }).click();
  await review.getByLabel("Nota").fill("Qué buena noche");
  await review.getByRole("button", { name: "Guardar en mi diario" }).click();
  await expect(review.getByText("Guardado en tu diario")).toBeVisible();

  // En el diario, con la portada y la cara.
  await page.goto("/diario");
  const entry = page.getByRole("link", { name: new RegExp(title) });
  await expect(entry).toBeVisible();
  await expect(entry.getByText("Genial")).toBeVisible();
  await expect(entry.locator("img")).toHaveCount(1);
  // La portada carga de verdad (URL firmada del bucket privado).
  await expect
    .poll(() => entry.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);

  // Al volver, la valoración sigue guardada.
  await entry.click();
  await expect(
    page.getByRole("region", { name: "¿Qué tal fue?" }).getByRole("radio", { name: "Genial" }),
  ).toHaveAttribute("aria-checked", "true");
});
