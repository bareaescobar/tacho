# Tacho

La ficha única de cada plan con tus amigos. PWA para móvil y PC.

- Producto y roadmap: [`PLAN.md`](./PLAN.md)
- Reglas para trabajar en el código: [`CLAUDE.md`](./CLAUDE.md)

## Arrancar en local

```bash
pnpm install
cp .env.example .env.local   # rellena las claves de Supabase
pnpm dev
```

Sin las variables de Supabase la app arranca igual (el proxy no refresca sesión).

## Login (Supabase Auth)

- Enlace mágico por correo, Google y sesión anónima para invitados (se usa a partir de H4).
- En el panel de Supabase → Authentication → URL Configuration: Site URL con la URL de producción y
  `…/auth/callback` (producción y `http://localhost:3000`) en Redirect URLs.
- Para los e2e con sesión, define en `.env.local` `E2E_EMAIL` y `E2E_PASSWORD` de un usuario de
  pruebas confirmado; si faltan, los tests con sesión se saltan.

## Comandos

| Comando                                             | Qué hace                                                           |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| `pnpm dev`                                          | Servidor de desarrollo (el service worker está desactivado en dev) |
| `pnpm build` · `pnpm start`                         | Build y servidor de producción                                     |
| `pnpm lint` · `pnpm typecheck` · `pnpm format`      | Calidad de código                                                  |
| `pnpm test`                                         | Tests unitarios (Vitest)                                           |
| `pnpm e2e`                                          | Tests e2e (Playwright: iPhone 13, Pixel 7 y escritorio 1280 px)    |
| `pnpm generate:tacho`                               | Regenera las poses SVG de Tacho y los iconos de la PWA             |
| `pnpm db:start` · `pnpm db:reset` · `pnpm db:types` | Supabase local (necesita Docker)                                   |

## Estructura

Ver `PLAN.md` §8. Lo más importante:

- `src/config/app.ts`: nombre de la app y colores de marca. `src/config/welcome.ts`: dedicatoria de la bienvenida.
- `src/content/voice/es.ts`: todos los textos con personalidad de Tacho (`arte` y `normal`).
- `src/components/tacho/`: `<Tacho pose="celebra" />` y `<TachoSays />`. Poses en `public/tacho/`.
- `src/components/layout/`: `AppShell` (barra inferior en móvil, barra lateral en PC).
- `src/lib/supabase/`: clientes de navegador, servidor y proxy. `src/proxy.ts` refresca la sesión.
- `src/app/sw.ts`: service worker (Serwist), servido en `/serwist/sw.js`.
