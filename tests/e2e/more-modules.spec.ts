import { expect, test, type Page } from "@playwright/test";

const uid = () => Math.random().toString(36).slice(2, 7);

async function planWith(page: Page, modules: string[]) {
  const title = `Juerga ${uid()}`;
  await page.goto("/nuevo");
  await page.getByLabel("Qué").fill(title);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await page.getByLabel("Añadir por nombre").fill("Ana");
  await page.getByRole("button", { name: "Añadir", exact: true }).click();
  await page.getByRole("button", { name: "Crear plan" }).click();
  await page.waitForURL(/\/plan\/[0-9a-f-]{36}/);
  await page.getByRole("link", { name: "Añadir al plan" }).click();
  const sheet = page.getByRole("dialog", { name: "Añadir al plan" });
  for (const m of modules) {
    await sheet.getByRole("button", { name: `Añadir ${m}` }).click();
    await expect(sheet.getByRole("button", { name: `Quitar ${m}` })).toBeVisible();
  }
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  return title;
}

test("playlist y turnos de ronda", async ({ page }) => {
  await planWith(page, ["Playlist", "Turnos de ronda"]);

  const playlist = page.getByRole("region", { name: "Playlist" });
  await playlist.getByLabel("Canción", { exact: true }).fill("Sevilla tiene un color especial");
  await playlist.getByRole("button", { name: "Añadir", exact: true }).click();
  const songs = playlist.getByRole("list", { name: "Canciones" });
  await expect(songs.getByText("Sevilla tiene un color especial")).toBeVisible();
  await expect(songs.getByRole("link", { name: "Spotify" })).toHaveAttribute(
    "href",
    /open\.spotify\.com\/search\/Sevilla/,
  );

  const rounds = page.getByRole("region", { name: "Turnos de ronda" });
  const next = rounds.getByTestId("next-round");
  await expect(next).toHaveText(/^Le toca a (ti|Ana)$/);
  const first = (await next.textContent())!;
  await rounds.getByRole("button", { name: "Ya ha pagado" }).click();
  await expect(next).not.toHaveText(first);
  await rounds.getByRole("button", { name: "Deshacer la última" }).click();
  await expect(next).toHaveText(first);
});

test("porras secretas, frases y cápsula del tiempo", async ({ page }) => {
  await planWith(page, ["Porras", "Frases del plan", "Cápsula del tiempo"]);

  const porras = page.getByRole("region", { name: "Porras" });
  await porras.getByLabel("Pregunta de la porra").fill("¿Cuántas cañas caen?");
  await porras.getByRole("button", { name: "Crear porra" }).click();
  const porra = porras.getByRole("listitem", { name: "¿Cuántas cañas caen?" });
  await porra.getByLabel("Tu apuesta").fill("6");
  await porra.getByRole("button", { name: "Apostar" }).click();
  await expect(porra.getByText("Han apostado: Tú")).toBeVisible();
  await porra.getByLabel("Resultado").fill("7");
  await porra.getByRole("button", { name: "Cerrar porra" }).click();
  await expect(porra.getByText("Resultado: 7")).toBeVisible();
  await expect(porra.getByText("🏆 Tú")).toBeVisible();

  const quotes = page.getByRole("region", { name: "Frases del plan" });
  await quotes.getByLabel("Frase", { exact: true }).fill("¡Hoy es el mejor día de mi vida!");
  await quotes.getByLabel("Quién la dijo").fill("Tacho");
  await quotes.getByRole("button", { name: "Guardar frase" }).click();
  await expect(quotes.getByText("«¡Hoy es el mejor día de mi vida!»")).toBeVisible();
  await expect(quotes.getByText("— Tacho")).toBeVisible();

  const capsule = page.getByRole("region", { name: "Cápsula del tiempo" });
  await capsule.getByRole("button", { name: "En 1 año" }).click();
  await capsule.getByRole("button", { name: "Guardar fecha" }).click();
  await expect(capsule.getByTestId("capsule-status")).toHaveText(/^🔒 Se abre el .* · 0 mensajes$/);
  await capsule.getByRole("textbox", { name: /Mi mensaje/ }).fill("Hola, yo del futuro");
  await capsule.getByRole("button", { name: "Guardar en la cápsula" }).click();
  await expect(capsule.getByTestId("capsule-status")).toHaveText(/· 1 mensaje$/);
  // El mensaje no se ve como abierto: sigue en el cuadro de texto.
  await expect(capsule.getByRole("list", { name: "Mensajes de la cápsula" })).toHaveCount(0);
});
