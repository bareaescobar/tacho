import { expect, test, type Page } from "@playwright/test";

const CATCHPHRASE = "¡Hoy es el mejor día de mi vida!";

async function skipWelcome(page: Page, baseURL: string | undefined) {
  await page.context().addCookies([{ name: "tacho_welcomed", value: "1", url: baseURL! }]);
}

function isMobile(projectName: string) {
  return projectName !== "desktop-1280";
}

test.describe("bienvenida", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("la primera vez Tacho se presenta y luego pide entrar", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/bienvenida$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(CATCHPHRASE);
    await expect(page.getByRole("img", { name: "Tacho saludando" })).toBeVisible();

    await page.getByRole("button", { name: "Empezar" }).click();
    await expect(page).toHaveURL(/\/entrar/);
    await expect(page.getByRole("heading", { name: "Entra en Tacho", level: 1 })).toBeVisible();

    // La bienvenida ya no vuelve a salir.
    await page.goto("/");
    await expect(page).toHaveURL(/\/entrar/);
  });
});

test.describe("AppShell", () => {
  test.beforeEach(async ({ page, baseURL }) => {
    await skipWelcome(page, baseURL);
  });

  test("Planes: la lista de planes o Tacho durmiendo si no hay", async ({ page }) => {
    await page.goto("/?vista=lista");
    await expect(page.getByRole("heading", { level: 1, name: "Planes" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Lista" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    const cards = page.locator('a[href^="/plan/"]');
    if ((await cards.count()) === 0) {
      await expect(page.locator('img[data-pose="duerme"]')).toBeVisible();
    } else {
      await expect(cards.first()).toBeVisible();
    }
  });

  test("navegación adaptada al dispositivo", async ({ page }, testInfo) => {
    await page.goto("/");
    const bottomNav = page.locator("nav.fixed");
    const sidebar = page.locator("aside").filter({ has: page.getByText("Nuevo plan") });

    if (isMobile(testInfo.project.name)) {
      await expect(bottomNav).toBeVisible();
      await expect(sidebar).toBeHidden();
      await bottomNav.getByRole("link", { name: "Diario" }).click();
      await expect(page.getByRole("heading", { name: "Diario", level: 1 })).toBeVisible();
      await expect(bottomNav.getByRole("link", { name: "Diario" })).toHaveAttribute(
        "aria-current",
        "page",
      );
      // Los objetivos táctiles miden al menos 44 px.
      const box = await bottomNav.getByRole("link", { name: "Perfil" }).boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);

      // En los formularios la barra se esconde y se sale con el botón de atrás.
      await bottomNav.getByRole("link", { name: "Nuevo plan" }).click();
      await expect(page.getByRole("heading", { name: "Nuevo plan", level: 1 })).toBeVisible();
      await expect(bottomNav).toBeHidden();
      await page.getByRole("link", { name: "Volver a Planes" }).click();
      await expect(bottomNav).toBeVisible();
    } else {
      await expect(bottomNav).toBeHidden();
      await expect(sidebar).toBeVisible();
      await sidebar.getByRole("link", { name: "Personas" }).click();
      await expect(page.getByRole("heading", { name: "Personas", level: 1 })).toBeVisible();

      // Atajo de teclado N → nuevo plan.
      await page.keyboard.press("n");
      await expect(page).toHaveURL(/\/nuevo$/);
    }
  });

  test("modo oscuro desde el perfil", async ({ page }) => {
    await page.goto("/perfil");
    await page.getByRole("radio", { name: "Oscuro" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("radio", { name: "Claro" }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("nivel de salero se guarda", async ({ page, context }) => {
    await page.goto("/perfil");
    await expect(page.getByRole("radio", { name: "Arte" })).toHaveAttribute("aria-checked", "true");
    await page.getByRole("radio", { name: "Normal" }).click();
    await expect(page.getByRole("radio", { name: "Normal" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    const cookies = await context.cookies();
    expect(cookies.find((c) => c.name === "tacho_salero")?.value).toBe("normal");
  });

  test("página que no existe", async ({ page }) => {
    const response = await page.goto("/no-existe");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("link", { name: "Ir al inicio" })).toBeVisible();
  });
});

test.describe("PWA", () => {
  test("manifest instalable", async ({ request }) => {
    const res = await request.get("/manifest.webmanifest");
    expect(res.ok()).toBe(true);
    const manifest = await res.json();
    expect(manifest.name).toBe("Tacho");
    expect(manifest.display).toBe("standalone");
    expect(manifest.start_url).toBe("/");
    const sizes = manifest.icons.map((i: { sizes: string }) => i.sizes);
    expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === "maskable")).toBe(true);
    for (const icon of manifest.icons) {
      expect((await request.get(icon.src)).ok(), icon.src).toBe(true);
    }
  });

  test("service worker registrado y página offline en caché", async ({ page, baseURL }) => {
    await skipWelcome(page, baseURL);
    const sw = await page.request.get("/serwist/sw.js");
    expect(sw.ok()).toBe(true);
    expect(sw.headers()["service-worker-allowed"]).toBe("/");

    await page.goto("/");
    const scope = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      return reg.scope;
    });
    expect(new URL(scope).pathname).toBe("/");

    const cached = await page.evaluate(async () => {
      const keys = await caches.keys();
      for (const key of keys) {
        const cache = await caches.open(key);
        const reqs = await cache.keys();
        if (reqs.some((r) => new URL(r.url).pathname === "/~offline")) return true;
      }
      return false;
    });
    expect(cached).toBe(true);
  });

  test("sin conexión muestra a Tacho y el botón de reintentar", async ({
    page,
    context,
    baseURL,
  }) => {
    await skipWelcome(page, baseURL);
    await page.goto("/");
    await page.evaluate(() => navigator.serviceWorker.ready);

    // Pestaña nueva sin red: el service worker sirve la página offline.
    await context.setOffline(true);
    const offlinePage = await context.newPage();
    await offlinePage.goto("/una-pagina-que-no-esta-en-cache");
    await expect(offlinePage.getByRole("button", { name: "Reintentar" })).toBeVisible();
    await expect(offlinePage.locator('img[data-pose="triste"]')).toBeVisible();
    await context.setOffline(false);
  });
});
