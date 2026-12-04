# CLAUDE.md — Tacho

Lee `PLAN.md` antes de cualquier tarea. Es la especificación de producto y el roadmap.

## Cómo trabajamos
- Trabaja **por hitos** (PLAN.md §9). Al empezar un hito, resume en 5 líneas qué vas a hacer; al terminar, lista lo hecho, cómo probarlo en el móvil y lo que queda pendiente.
- No adelantes funcionalidades de hitos futuros. Si ves que algo condiciona el diseño, déjalo preparado (tipos, columnas) sin implementarlo.
- Commits pequeños y descriptivos, en español, con formato `feat(plan): …`, `fix(whatsapp): …`.

## Stack
Next.js (App Router) + TypeScript estricto · Tailwind + shadcn/ui · lucide-react · Supabase (`@supabase/ssr`) · Serwist (PWA) · zod · date-fns (locale `es`, zona Europe/Madrid) · Vitest · Playwright · Vercel.

## Reglas
- **Idioma de la interfaz:** español de España, tuteo. Código, nombres de tablas y variables en **inglés**.
- **Tacho es la mascota y la voz de la app** (PLAN.md §1b): un sevillano de Triana simpático y gracioso, con la frase "¡Hoy es el mejor día de mi vida!". Es un personaje original: nunca imites ni nombres a personas reales. Los textos con personalidad van **solo** en `src/content/voice/es.ts`, con sus variantes `arte` y `normal`. Los botones y etiquetas son claros y neutros.
- **Mobile-first, pero también PC.** Diseña para 375 px y una sola mano, y adapta a ≥ 768 px con barra lateral y dos columnas. Es una PWA instalable en móvil y escritorio.
- **No implementes nada de PLAN.md §12** (ideas pendientes de decidir) salvo que se pida expresamente.
- **Base de datos:** todo cambio va como migración SQL en `supabase/migrations/`. RLS activado en todas las tablas, sin excepción. Después de migrar, regenera los tipos (`supabase gen types`).
- **Dinero** en céntimos (`integer`). **Fechas** en `timestamptz`; se muestran en Europe/Madrid.
- **Lógica pura** (gastos, sorteos, amigo invisible, estados del plan) en `src/lib/**`, sin dependencias de React ni de Supabase, y **con tests unitarios**.
- **Sorteos y amigo invisible** solo en el servidor (RPC `SECURITY DEFINER` o server action), nunca en el cliente.
- **Módulos** autocontenidos en `src/modules/<key>/` según PLAN.md §5. Regístralos en `registry.ts`.
- **WhatsApp:** todos los mensajes salen de `src/lib/whatsapp/messages.ts`. Los deep links son `https://wa.me/?text=` (elegir chat) y `https://wa.me/<tel>?text=` (persona). Los grupos no se pueden crear por código: usa el flujo guiado de PLAN.md §6.4.
- **Mapas:** enlaces universales generados en `src/lib/maps/`, sin APIs de pago.
- **Privacidad:** `plan_reviews`, `family_points_ledger` y `secret_santa_assignments` solo los lee su dueño. Los teléfonos solo los ve el organizador.
- **Componentes:** usa shadcn antes de crear componentes propios. Ningún color fijo en el código: todo con tokens del tema (también el modo oscuro).
- **Errores** amables para el usuario con la voz de Tacho ("Ojú, algo ha fallado. ¿Lo intentamos otra vez?") y detallados en la consola o los logs.

## Comandos
- `pnpm dev` · `pnpm build` · `pnpm lint` · `pnpm test` (Vitest) · `pnpm e2e` (Playwright)
- `supabase start` · `supabase db reset` · `supabase migration new <nombre>` · `supabase gen types typescript --local > src/lib/supabase/types.ts`

## Definición de "hecho" para un hito
1. `pnpm lint`, `pnpm test` y `pnpm build` pasan.
2. Migraciones aplicadas y tipos regenerados.
3. Probado en móvil (Playwright, iPhone 13 y Pixel 7) y en escritorio (1280 px).
4. Checklist de prueba manual escrito en el resumen final.
