import { expect, test } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

test("crear plan → invitar por WhatsApp, vincular el grupo y abrir el enlace público", async ({
  page,
  browser,
}) => {
  const title = `Pádel inv ${uid()}`;
  await page.goto("/nuevo?modo=rapido");
  await page.getByRole("button", { name: "Partido" }).click();
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByLabel("Añadir por nombre").fill("Lucía");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();

  // Confirmación de creado con salida a Mis planes.
  await expect(page.getByRole("link", { name: "Ir a mis planes" })).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Volver a mis planes", exact: true }),
  ).toHaveAttribute("href", "/");

  // Panel Invitar abierto: mensaje con el enlace general y enlace personal de Lucía.
  await page.getByRole("link", { name: "Invitar a la gente" }).click();
  const message = page.getByLabel("Mensaje para el grupo o cualquier chat");
  await expect(message).toBeVisible();
  await expect(message).toHaveValue(new RegExp(`¡Plan! ${title}[\\s\\S]*/p/[A-Za-z0-9_-]+`));
  const shareUrl = (await message.inputValue()).match(/https?:\/\/\S+\/p\/[A-Za-z0-9_-]+/)![0];
  await expect(page.getByRole("link", { name: "Enviar por WhatsApp" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\?text=/,
  );
  await expect(
    page.getByRole("link", { name: "Enviar invitación a Lucía por WhatsApp" }),
  ).toHaveAttribute("href", /%2Fi%2F[A-Za-z0-9_-]+/);

  // Grupo de WhatsApp: paso a paso y vincular el enlace.
  const group = page.getByRole("region", { name: "Grupo de WhatsApp" });
  await group.getByRole("button", { name: "Crear grupo de WhatsApp" }).click();
  await expect(group.getByText(/Pádel inv \w+/).first()).toBeVisible();
  await group.getByLabel("Enlace del grupo").fill("esto no vale");
  await group.getByRole("button", { name: "Guardar grupo" }).click();
  await expect(group.getByRole("alert")).toContainText("chat.whatsapp.com");
  await group.getByLabel("Enlace del grupo").fill("Únete: https://chat.whatsapp.com/E2eTest123");
  await group.getByRole("button", { name: "Guardar grupo" }).click();
  await expect(group.getByRole("link", { name: "Abrir grupo de WhatsApp" })).toHaveAttribute(
    "href",
    "https://chat.whatsapp.com/E2eTest123",
  );
  await expect(group.getByRole("link", { name: "Recordatorio" })).toHaveAttribute(
    "href",
    /^https:\/\/wa\.me\/\?text=.*Recordatorio/,
  );

  // Enlace general sin sesión: ficha en lectura y "¿Quién eres?".
  const guest = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const guestPage = await guest.newPage();
  await guestPage.goto(shareUrl.replace(/^https?:\/\/[^/]+/, ""));
  await expect(guestPage.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(guestPage.getByText("Prueba E2E te invita")).toBeVisible();
  await expect(guestPage.getByRole("link", { name: "Abrir grupo de WhatsApp" })).toBeVisible();
  await guestPage.getByRole("button", { name: "Lucía" }).click();
  await expect(guestPage.getByRole("button", { name: "Voy", exact: true })).toBeVisible();
  const og = guestPage.locator('meta[property="og:title"]');
  await expect(og).toHaveAttribute("content", new RegExp(title));

  // Responder sin cuenta: entra como invitado, se vincula a Lucía y ve la ficha.
  await guestPage.getByLabel("Nota (opcional)").fill("Llego tarde");
  await guestPage.getByRole("button", { name: "Voy", exact: true }).click();
  await expect(guestPage).toHaveURL(/\/plan\/[0-9a-f-]{36}\?respondido=1$/);
  await expect(guestPage.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(guestPage.getByRole("region", { name: /^Van/ }).getByText("Lucía")).toBeVisible();
  await expect(guestPage.getByRole("button", { name: "Voy", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await guest.close();
});

test("un enlace que no existe muestra un aviso amable", async ({ browser }) => {
  const guest = await browser.newContext({
    baseURL: test.info().project.use.baseURL,
    storageState: { cookies: [], origins: [] },
  });
  const page = await guest.newPage();
  await page.goto("/p/noexiste1234567");
  await expect(page.getByRole("link", { name: /Ir a Tacho/ })).toBeVisible();
  await guest.close();
});
