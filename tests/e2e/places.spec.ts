import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("lugares, info clave y resumen del plan", async ({ page, context, browserName }) => {
  const title = `Pádel e2e ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByRole("button", { name: "Partido" }).click();
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByRole("button", { name: "Mañana", exact: true }).click();
  await page.getByLabel(/Hora/).fill("10:00");
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  const planUrl = page.url().replace(/\?.*$/, "");

  // Sin sitio todavía → añadir pegando un enlace de Google Maps.
  await expect(page.getByText("Todavía no hay sitio.")).toBeVisible();
  await page.getByRole("link", { name: "Añadir lugar" }).click();
  await page.getByText("¿Lo tienes en Google Maps? Pega el enlace").click();
  await page
    .getByLabel("Enlace de Google Maps o Apple Maps")
    .fill(
      "https://www.google.com/maps/place/Club+Triana,+Calle+Betis+1,+Sevilla/@37.38,-6.0,17z/data=!3m1!4b1!8m2!3d37.3826!4d-5.9963",
    );
  await expect(page.getByLabel("Nombre")).toHaveValue("Club Triana");
  await expect(page.getByLabel(/Dirección/)).toHaveValue("Calle Betis 1, Sevilla");
  await expect(page.getByLabel("Es el lugar oficial del plan")).toBeChecked();
  await page.getByRole("button", { name: "Guardar lugar" }).click();

  const official = page.getByRole("region", { name: "Lugar oficial" });
  await expect(official.getByRole("heading", { name: "Club Triana" })).toBeVisible();
  await expect(official.getByRole("link", { name: "Waze" })).toHaveAttribute(
    "href",
    /ll=37\.3826%2C-5\.9963/,
  );
  await expect(official.getByText(/^Cambiado/)).toHaveCount(0);

  // Mini mapa con teselas de OpenStreetMap, sin APIs de pago.
  await expect(official.getByRole("link", { name: "Ver Club Triana en el mapa" })).toBeVisible();
  await expect(official.getByTestId("mini-map").locator("div").first()).toHaveAttribute(
    "style",
    /tile\.openstreetmap\.org\/16\//,
  );
  await expect(official.getByRole("link", { name: "© OpenStreetMap" })).toBeVisible();

  // Segundo sitio escrito a mano, sin hacerlo oficial; luego se hace oficial.
  await page.getByRole("link", { name: "Añadir otro sitio" }).click();
  await page.getByLabel("Nombre").fill("Bar Manolo");
  await page.getByLabel(/Dirección/).fill("Calle Pureza 5, Sevilla");
  await page.getByRole("button", { name: "Punto de encuentro" }).click();
  await page.getByLabel("Es el lugar oficial del plan").uncheck();
  await page.getByRole("button", { name: "Guardar lugar" }).click();
  await expect(
    page.getByRole("region", { name: "Otros sitios" }).getByText("Bar Manolo"),
  ).toBeVisible();
  await page.getByRole("button", { name: "Hacer oficial" }).click();
  await expect(official.getByRole("heading", { name: "Bar Manolo" })).toBeVisible();
  await expect(official.getByText("Cambiado ahora mismo")).toBeVisible();
  await expect(official.getByRole("link", { name: "Google Maps" })).toHaveAttribute(
    "href",
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("Bar Manolo, Calle Pureza 5, Sevilla")}`,
  );

  // Info clave con sugerencias de la plantilla y teléfono como enlace.
  await page.getByRole("link", { name: "Añadir al plan" }).click();
  await page
    .getByRole("dialog", { name: "Añadir al plan" })
    .getByRole("link", { name: "Añadir dato clave" })
    .click();
  await page.getByRole("button", { name: "Pista" }).click();
  await page.getByLabel("Dato").fill("3");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  const info = page.getByRole("region", { name: "Info clave" });
  await expect(info.getByText("Pista")).toBeVisible();
  // Aviso de guardado con Tacho.
  await expect(page.locator("[data-sonner-toast]").first()).toBeVisible();
  // El formulario se vacía al guardar.
  await expect(page.getByLabel("Etiqueta")).toHaveValue("");
  await expect(page.getByLabel("Dato")).toHaveValue("");
  await page.getByLabel("Etiqueta").fill("Teléfono club");
  await page.getByLabel("Dato").fill("956 00 00 00");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await expect(info.getByRole("link", { name: "956 00 00 00" })).toHaveAttribute(
    "href",
    "tel:956000000",
  );

  // Historial y resumen.
  await page.getByText("Historial").click();
  await expect(page.getByText(/ha cambiado el sitio: ahora es en Bar Manolo/)).toBeVisible();

  if (browserName === "chromium") {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.getByRole("button", { name: "Copiar resumen del plan" }).click();
    await expect(page.getByRole("button", { name: "Resumen copiado" })).toBeVisible();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain(`⚽ ${title}`);
    expect(text).toContain("📅 Mañana · 10:00");
    expect(text).toContain("📍 Bar Manolo · Calle Pureza 5, Sevilla");
    expect(text).toContain("📌 Pista: 3");
  }

  // Limpieza.
  await page.goto(planUrl);
  await page.getByRole("button", { name: "Eliminar plan" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Eliminar" }).click();
  await expect(page).toHaveURL(/eliminado=1/);
});

test.describe("buscador de sitios", () => {
  // El service worker haría la petición por su cuenta y no se podría simular.
  test.use({ serviceWorkers: "block" });

  test("buscar un sitio rellena nombre, dirección y coordenadas", async ({ page }) => {
    await page.route(/photon\.komoot\.io\/api/, (route) =>
      route.fulfill({
        json: {
          type: "FeatureCollection",
          features: [
            {
              type: "Feature",
              geometry: { type: "Point", coordinates: [-5.9963, 37.3826] },
              properties: {
                osm_type: "N",
                osm_id: 1,
                name: "Bodeguita Triana",
                street: "Calle Pureza",
                housenumber: "12",
                city: "Sevilla",
              },
            },
          ],
        },
      }),
    );
    const title = `Cañas e2e ${uid()}`;
    await page.goto("/nuevo?modo=rapido");
    await page.getByLabel("Qué").fill(title);
    await page.getByRole("button", { name: "Siguiente" }).click();
    await page.getByRole("button", { name: "Crear plan" }).click();
    await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await page.getByRole("link", { name: "Añadir lugar" }).click();
    await page.getByRole("combobox").fill("bodeguita");
    await page.getByRole("option", { name: /Bodeguita Triana/ }).click();
    await expect(page.getByLabel("Nombre")).toHaveValue("Bodeguita Triana");
    await expect(page.getByLabel(/Dirección/)).toHaveValue(/Calle Pureza 12/);
    await page.getByRole("button", { name: "Guardar lugar" }).click();
    const official = page.getByRole("region", { name: "Lugar oficial" });
    await expect(official.getByRole("link", { name: "Waze" })).toHaveAttribute(
      "href",
      /ll=37\.3826%2C-5\.9963/,
    );
  });
});
