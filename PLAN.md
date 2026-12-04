# TACHO — Plan de producto y desarrollo

> **Tacho** es el nombre de la app y de su mascota. El nombre está centralizado en `src/config/app.ts` (`APP_NAME`).
> Documento pensado para que Claude Code construya la app por hitos. Léelo entero antes de empezar; trabaja hito a hito.
> Las ideas sacadas de otras apps están en §12 **pendientes de decidir**: no se implementan hasta que se aprueben.

---

## 1. Qué es y por qué

Organizar cualquier cosa con amigos es un caos: mensajes perdidos en WhatsApp, tres sitios propuestos y nadie sabe cuál es el bueno, gente que se cae sin avisar, cuentas sin cuadrar, "¿quién traía el hielo?".

**Tacho es la ficha única de cada plan.** Todo lo importante de un plan (cuándo, dónde, quién va, qué hay que llevar, cuánto ha costado, fotos) vive en un sitio, siempre actualizado. **WhatsApp sigue siendo el canal de conversación**; Tacho es la fuente de verdad, y está vinculado al grupo de WhatsApp del plan.

Como efecto secundario, cada usuario acumula un **diario de su vida social**: con quién pasa el tiempo, qué planes hace y qué tal fueron.

Nace como regalo para un amigo (Tacho) y su gente, pero **está pensada para cualquier grupo de amigos**: nada de la app depende de un grupo concreto, y todo usuario puede crear sus cuadrillas y planes.

**Es app y web a la vez:** una PWA que se usa en el móvil y en el PC, se instala en los dos (Android, iPhone, Chrome/Edge en escritorio) y funciona igual en el navegador sin instalar.

### Principios de diseño (no negociables)

1. **Un plan rápido se crea en < 15 segundos.** Una caña un martes no puede exigir un formulario.
2. **Los invitados no necesitan instalar nada ni registrarse** para ver el plan y responder. Llega un enlace por WhatsApp → lo abren → responden.
3. **Un solo lugar "oficial" por plan.** Nunca hay duda de a dónde ir.
4. **Amable, cálido, sin culpa.** Textos cercanos, en español de España, con humor ligero. Nada de rankings de amigos ni juicios.
5. **Privado por defecto.** Las valoraciones y el diario personal solo los ve su dueño.
6. **Modular.** El núcleo del plan es pequeño; todo lo demás son módulos que se "instalan" en cada plan.
7. **Mobile-first, pero de verdad usable en PC.** Se diseña primero para el móvil con una mano; en escritorio el layout se adapta (barra lateral, dos columnas), no es un móvil estirado.
8. **Tacho acompaña, no estorba.** La mascota da personalidad y alegría, pero nunca bloquea una acción ni obliga a leer chistes para hacer algo.

---

## 1b. Tacho, la mascota y la voz de la app

### Quién es Tacho

Tacho es un **sevillano de Triana**: simpático, gracioso, muy andaluz. Todo el mundo quiere quedar con él y él quiere estar con todo el mundo. Es el amigo que lía a todos para hacer planes y que disfruta cada uno como si fuera el primero.

Su frase de cabecera: **"¡Hoy es el mejor día de mi vida!"**, que dice en cada plan.

Tono de inspiración: el humor andaluz de monologuista, cercano, exagerado con cariño y sin malicia. **Tacho es un personaje original:** nunca se imita, se nombra ni se parece a personas reales famosas.

### Personalidad aplicada a la app

| Rasgo | Cómo se nota en la app |
|---|---|
| Le encanta quedar | Celebra cada plan creado y confirmado; anima cuando hace tiempo que no hay planes |
| Quiere estar con todos | Invita a sumar gente, saluda a los nuevos en el plan |
| Optimista sin remedio | Errores y estados vacíos en positivo; las caídas le dan pena, pero no culpa a nadie |
| Gracioso, andaluz | Microtextos con salero ("¡Qué arte!", "¡Esto va a ser un planazo, quillo!", "Ojú…") |
| Su frase | "¡Hoy es el mejor día de mi vida!" el día del plan, al confirmar y en la pantalla de "¿Qué tal fue?" |

### Dónde aparece Tacho

- **Bienvenida y onboarding**: se presenta él.
- **Crear plan**: el asistente "Monta un plan con Tacho" (§6.1) le pone su voz a las preguntas.
- **Estados vacíos**: "Aquí no hay ni un plan, quillo… ¿una cervecita esta semana? 🍻"
- **Momentos clave**: plan confirmado (Tacho celebrando y confeti), día del plan (su frase), alguien se cae (Tacho triste: "Ay, qué pena más grande… Fulano se ha caído 😢"), plan terminado ("¿Qué tal ha ido? ¡Sube alguna foto!").
- **Errores**: "Ojú, algo ha fallado. ¿Lo intentamos otra vez?"
- **Carga**: frases cortas rotatorias ("Avisando a la peña…", "Buscando sitio en la terraza…").
- **No aparece** en mitad de flujos rápidos (responder "Voy", añadir un gasto…): ahí, solo la UI limpia.

### Estados (poses) de la mascota

`saluda`, `contento`, `celebra` (brazos arriba, confeti), `piensa`, `triste`, `duerme` (sin planes), `foto` (con el móvil haciendo una foto), `ruleta` (girando la ruleta). Cada pose es un SVG en `public/tacho/<pose>.svg` y se usa con el componente `<Tacho pose="celebra" size="md" />`.

En el MVP las poses son **ilustraciones sencillas en SVG** (personaje redondeado, amable, estilo plano) que se pueden sustituir más adelante por las de un ilustrador sin tocar el código.

### "Nivel de salero" (para que sirva a todo el mundo)

En Perfil: **Salero 🔥 Arte** (andaluz a tope, por defecto) / **Salero 🙂 Normal** (cercano y simpático, pero neutro). Todos los textos con personalidad salen de `src/content/voice/` con las dos variantes, por ejemplo:

```ts
// src/content/voice/es.ts
export const voice = {
  emptyHome: {
    arte: 'Aquí no hay ni un plan, quillo… ¿Una cervecita esta semana? 🍻',
    normal: 'Todavía no hay planes. ¿Una cerveza esta semana? 🍻',
  },
  planConfirmed: {
    arte: '¡Hoy es el mejor día de mi vida! Plan confirmado 🎉',
    normal: '¡Plan confirmado! 🎉',
  },
  // …
};
```

Los textos funcionales (botones, etiquetas, fechas) son claros y neutros en ambos niveles: la gracia va en los mensajes, no en los botones.

### Reglas de la voz

- Cariñosa, nunca faltona ni con dobles sentidos. Nada de estereotipos negativos.
- Expresiones andaluzas comprensibles para cualquier hispanohablante.
- Frases cortas: una línea en móvil.
- Variedad: cada momento tiene 3–5 variantes y se elige una al azar, para que no canse.
- "¡Hoy es el mejor día de mi vida!" se reserva para los momentos de plan (confirmado, día del plan, recuerdo), para que no pierda la gracia.

---

## 2. Stack técnico

| Capa | Elección | Motivo |
|---|---|---|
| Frontend | **Next.js (App Router) + TypeScript** | PWA, SSR para las páginas de invitado compartibles |
| UI | **Tailwind CSS + shadcn/ui**, iconos **lucide-react** | Rápido, consistente, accesible |
| PWA | Manifest + service worker (**Serwist**) | Instalable en Android/iOS sin cuenta de desarrollador |
| Backend | **Supabase**: Postgres, Auth, Storage, Realtime, Edge Functions | Cuentas, permisos por fila (RLS), fotos y tiempo real sin montar servidor |
| Notificaciones | **Web Push (VAPID)** enviado desde Edge Function o route handler | Avisos de caídas, cambios de lugar, etc. |
| Hosting | **Vercel** | Deploy automático desde Git |
| Validación | **zod** | Formularios y payloads |
| Fechas | **date-fns** con locale `es` | Formatos en español, zona Europe/Madrid |
| Estado servidor | Server Actions + **TanStack Query** en cliente donde haga falta tiempo real | |
| Tests | **Vitest** (lógica: repartos, sorteos, amigo invisible) + **Playwright** (flujos críticos) | |

**Limitaciones conocidas de PWA (diseñar con ellas en mente):**
- **iPhone:** las notificaciones push solo funcionan si el usuario añade la app a la pantalla de inicio (iOS 16.4+). Mostrar un aviso guiado para instalarla.
- **Contactos del móvil:** la Contact Picker API funciona en Chrome Android; **no en iPhone**. Detectar soporte (`'contacts' in navigator`) y, si no existe, usar el fallback (escribir nombre + teléfono opcional, o simplemente compartir enlace).
- **WhatsApp:** no se puede crear un grupo ni añadir miembros por código. Se hace con un flujo guiado (ver §6.4).
- Más adelante, si se saca cuenta de desarrollador, envolver con **Capacitor** para tener app nativa (contactos en iOS, push fiable) reutilizando el mismo código.

---

## 3. Conceptos del dominio

- **Usuario**: persona con cuenta. Puede ser **anónima** (invitado que respondió desde un enlace; Supabase anonymous sign-in) y "convertirse" en cuenta completa después sin perder datos.
- **Cuadrilla**: grupo permanente de personas (los del pádel, los del pueblo…). Opcional; sirve para crear planes en dos toques.
- **Plan**: la unidad central. Tiene un **núcleo** fijo y **módulos** opcionales.
- **Participante**: persona invitada a un plan. Puede ser un usuario o un **invitado pendiente** (solo nombre/teléfono hasta que abre su enlace).
- **Lugar**: sitio asociado al plan. Hay **uno oficial**; puede haber más (paradas de un itinerario, punto de encuentro).
- **Info clave**: datos fijados del plan (número de pista, código de la puerta, teléfono de la reserva, qué llevar…).
- **Módulo**: funcionalidad instalable en un plan (lista de "quién trae qué", gastos, ruleta, amigo invisible…).
- **Plantilla**: combinación predefinida de módulos para un tipo de plan.
- **Evento de plan**: registro de lo que pasa (alguien se cae, cambia el lugar, se fija la fecha…). Alimenta avisos e historial.
- **Valoración**: opinión **privada** de cada usuario sobre un plan pasado (diario).

### Ciclo de vida de un plan

```
borrador → propuesto (votando fecha/lugar) → confirmado → en curso → terminado
                                       ↘ cancelado
```

- `propuesto`: hay votación de fecha y/o lugar abierta.
- `confirmado`: fecha y lugar oficial fijados.
- `terminado`: pasa automáticamente al acabar (`ends_at`, o `starts_at` + duración estimada). Dispara la notificación "¿Qué tal fue?" y abre el álbum.

---

## 4. Modelo de datos (Supabase / Postgres)

> Todas las tablas con `id uuid default gen_random_uuid()`, `created_at timestamptz default now()`. RLS activado en **todas**. Dinero siempre en **céntimos (integer)**. Fechas en `timestamptz`.

### Núcleo

```sql
profiles (
  id uuid pk references auth.users,
  display_name text not null,
  avatar_url text,
  phone text,                -- opcional, E.164
  is_anonymous boolean default false,
  created_at
)

crews (
  id, name text, emoji text, created_by uuid → profiles, created_at
)

crew_members (
  crew_id → crews, user_id → profiles, role text check (role in ('admin','member')),
  primary key (crew_id, user_id)
)

plans (
  id,
  title text not null,
  emoji text,
  description text,
  template_key text,             -- 'quick','dinner','bbq','birthday','trip','sport','party','custom'
  status text check (status in ('draft','proposed','confirmed','ongoing','done','cancelled')),
  starts_at timestamptz,          -- null mientras se vota la fecha
  ends_at timestamptz,
  all_day boolean default false,
  crew_id uuid null → crews,
  created_by uuid → profiles,
  whatsapp_group_url text,        -- https://chat.whatsapp.com/...
  cover_photo_path text,
  share_token text unique,        -- para el enlace público del plan
  max_participants int,           -- p.ej. 4 para pádel, 10/14 para fútbol
  created_at, updated_at
)

plan_participants (
  id,
  plan_id → plans,
  user_id uuid null → profiles,   -- null = invitado pendiente
  guest_name text,                -- si aún no es usuario
  guest_phone text,               -- para enviar por wa.me
  invite_token text unique,       -- enlace personal de respuesta
  role text check (role in ('organizer','co_organizer','guest')),
  rsvp text check (rsvp in ('pending','going','partial','maybe','not_going')) default 'pending',
  rsvp_note text,                 -- "llego a las 22h", "solo a comer"
  responded_at timestamptz,
  is_substitute boolean default false,   -- lista de suplentes
  created_at
)

plan_places (
  id, plan_id → plans,
  name text not null,             -- "Bar La Taberna"
  address text,
  lat double precision, lng double precision,
  maps_url text,                  -- enlace pegado por el usuario (Google Maps, etc.)
  kind text check (kind in ('venue','meeting_point','stop','accommodation')),
  is_official boolean default false,   -- SOLO UNO true por plan (índice único parcial)
  notes text,                     -- "entrada por la calle de atrás"
  sort_order int,
  created_by, created_at
)
-- create unique index one_official_place on plan_places(plan_id) where is_official;

plan_key_info (
  id, plan_id → plans,
  icon text,                      -- nombre de icono lucide
  label text,                     -- "Pista", "Código puerta", "Teléfono reserva"
  value text,                     -- "Pista 3", "4512#", "956 00 00 00"
  is_link boolean default false,
  sort_order int, created_by, created_at
)

plan_events (                     -- historial + fuente de notificaciones
  id, plan_id → plans,
  actor_id uuid → profiles,
  type text,                      -- ver lista abajo
  payload jsonb,
  created_at
)
-- tipos: plan_created, participant_joined, rsvp_changed, participant_dropped,
--        date_fixed, time_changed, place_changed, place_added, key_info_changed,
--        module_added, expense_added, raffle_done, secret_santa_drawn,
--        photo_added, plan_cancelled, plan_done

plan_photos (
  id, plan_id, user_id, storage_path text, caption text, taken_at timestamptz, created_at
)  -- bucket privado 'plan-photos', acceso solo para participantes

plan_reviews (                    -- DIARIO PRIVADO: solo el propio usuario lee/escribe
  plan_id, user_id, rating int check (rating between 1 and 5),
  tags text[],                    -- 'risas','buena_conversacion','desconecte','me_cargo','cansado'
  note text, created_at,
  primary key (plan_id, user_id)
)

push_subscriptions (
  id, user_id, endpoint text unique, p256dh text, auth text, user_agent text, created_at
)

notification_prefs (
  user_id pk, drops boolean default true, changes boolean default true,
  reminders boolean default true, after_plan boolean default true
)
```

### Votaciones (fecha, lugar, genérica)

```sql
polls (
  id, plan_id, kind text check (kind in ('date','place','generic')),
  question text, is_closed boolean default false, multi_choice boolean default true, created_by, created_at
)
poll_options (
  id, poll_id, label text,
  starts_at timestamptz,          -- para kind='date'
  ends_at timestamptz,
  place_id uuid null → plan_places,   -- para kind='place'
  sort_order int
)
poll_votes (
  option_id, participant_id → plan_participants,
  answer text check (answer in ('yes','maybe','no')),
  primary key (option_id, participant_id)
)
```
Al cerrar una votación de fecha → se fija `plans.starts_at`; de lugar → se marca `is_official`. Ambos generan `plan_events`.

### Módulos

```sql
plan_modules (
  plan_id, module_key text, config jsonb default '{}', sort_order int, enabled boolean default true,
  primary key (plan_id, module_key)
)

-- Quién trae qué
bring_items (
  id, plan_id, name text, quantity text,      -- "2 bolsas", "6 L"
  category text,                               -- 'bebida','comida','hielo','utensilios','otros'
  assigned_participant_id uuid null,           -- null = sin asignar ("¿quién se lo pide?")
  is_done boolean default false, created_by, created_at
)

-- Gastos (estilo Splitwise)
expenses (
  id, plan_id, description text, amount_cents int, currency text default 'EUR',
  paid_by_participant_id uuid, split_mode text check (split_mode in ('equal','amounts','shares')),
  created_by, created_at
)
expense_splits (
  expense_id, participant_id, amount_cents int,
  primary key (expense_id, participant_id)
)
settlements (                                  -- "Fulano ya me ha pagado"
  id, plan_id, from_participant_id, to_participant_id, amount_cents int, created_at
)

-- Ruleta / sorteos
raffles (
  id, plan_id, title text,                     -- "¿Quién va a por la bebida?"
  candidate_ids uuid[],                        -- participant ids
  winner_participant_id uuid, seed text,       -- semilla guardada = sorteo verificable
  created_by, created_at
)

-- Amigo invisible
secret_santa (
  plan_id pk, budget_cents int, reveal_at timestamptz,
  exclusions jsonb,                            -- [[a,b]] parejas que no pueden tocarse
  drawn_at timestamptz
)
secret_santa_assignments (
  plan_id, giver_participant_id, receiver_participant_id,
  wishlist text,                               -- del receptor, visible para su giver
  primary key (plan_id, giver_participant_id)
)
-- RLS: cada usuario SOLO ve la fila donde él es giver. Ni el organizador ve el resto.
-- El sorteo se hace en una función SECURITY DEFINER (server-side), nunca en cliente.

-- Coches (fase 2)
car_rides (id, plan_id, driver_participant_id, seats int, from_text text, departure_at timestamptz)
car_ride_passengers (ride_id, participant_id, primary key(ride_id, participant_id))

-- Family points (fase 3, privado)
family_points_ledger (
  id, user_id, partner_user_id uuid null, delta int, reason text, plan_id uuid null, created_at
)
```

### Reglas RLS (resumen)

- Un usuario ve un plan si es participante, si es miembro de su cuadrilla o si accede con un `share_token`/`invite_token` válido (a través de funciones RPC que validan el token).
- Solo organizadores/co-organizadores editan título, fecha, lugar oficial, info clave y módulos instalados.
- Cualquier participante puede: responder, votar, añadir/coger cosas de "quién trae qué", añadir gastos, subir fotos y proponer lugares.
- `plan_reviews` y `family_points_ledger`: solo el propio usuario.
- `secret_santa_assignments`: solo el giver de cada fila.
- El contador de "caídas" se calcula a partir de `plan_events` y **no se muestra públicamente** en el MVP.

---

## 5. Arquitectura de módulos

Cada módulo es una carpeta autocontenida:

```
src/modules/
  registry.ts                 # lista de módulos disponibles
  bring-list/
    manifest.ts               # { key, name, icon, description, defaultConfig, phase }
    PlanCard.tsx              # tarjeta resumen en la ficha del plan
    PlanSection.tsx           # vista completa del módulo
    actions.ts                # server actions
    schema.ts                 # zod
  expenses/
  raffle/
  secret-santa/
  polls/
  car-rides/
  ...
```

```ts
// manifest
export type ModuleManifest = {
  key: 'bring_list' | 'expenses' | 'raffle' | 'secret_santa' | 'poll' | 'car_rides' | ...;
  name: string;           // "Quién trae qué"
  icon: LucideIconName;
  description: string;    // una línea, tono cercano
  phase: 1 | 2 | 3;
  defaultConfig: Record<string, unknown>;
};
```

La ficha del plan renderiza el núcleo y debajo las `PlanCard` de los módulos instalados, en orden. Un botón **"+ Añadir al plan"** abre el catálogo de módulos.

### Plantillas

| Plantilla | Emoji | Módulos preinstalados | Notas |
|---|---|---|---|
| Rápido (caña, café) | 🍺 | — | Solo núcleo. Por defecto "hoy" |
| Comida / cena | 🍽️ | gastos | |
| Barbacoa / en casa | 🔥 | quién trae qué, gastos | Lista sugerida: carbón, hielo, bebida, pan… |
| Cumpleaños | 🎂 | quién trae qué, bote regalo (fase 2) | |
| Viaje / escapada | 🧳 | gastos, coches (f2), info clave de alojamiento | Fechas inicio–fin |
| Partido (fútbol/pádel) | ⚽🎾 | gastos (pista), ruleta de equipos (f2) | `max_participants`, suplentes |
| Fiesta / lote | 🎉 | quién trae qué, ruleta, gastos | Ruleta "¿quién va a comprar?" |
| Amigo invisible | 🎁 | amigo invisible | |
| Personalizado | ✨ | — | |

---

## 6. Funcionalidades detalladas

### 6.1 Crear plan (flujo rápido)

Pantalla única, progresiva, con todo opcional salvo el título:

1. **Plantilla** (fila de chips con emoji). Por defecto "Rápido".
2. **Qué**: título con sugerencias según la plantilla ("Cañas", "Pádel", "Barbacoa en casa de…").
3. **Cuándo**: atajos (Hoy, Mañana, Este finde, Elegir fecha) **o** "Que voten" → crea una votación de fecha con varias opciones.
4. **Dónde**: ver §6.3. Opcional.
5. **Quién**: cuadrilla (añade a todos), personas recientes, contactos del móvil (si hay soporte) o "Añadir por nombre".
6. **Crear** → se abre la ficha del plan con el panel "Invitar" desplegado (WhatsApp, §6.4).

Objetivo medible: plan rápido con 3 personas en ≤ 15 s.

**Dos modos de crear, mismo resultado:**
- **Rápido** (el de arriba): una sola pantalla, para quien ya sabe lo que quiere.
- **"Monta un plan con Tacho"**: asistente conversacional, una pregunta por pantalla con la voz de Tacho ("¿Qué nos liamos, quillo?" → "¿Cuándo?" → "¿Dónde?" → "¿Quién se viene?"). Cada respuesta son botones grandes o chips, nunca texto obligatorio. Es determinista (sin IA) y genera exactamente el mismo plan que el modo rápido. Es el modo por defecto la primera vez; después recuerda el último usado.

**Desde PC:** el mismo flujo en un panel o diálogo centrado. Se puede pegar directamente un enlace de Google Maps en "Dónde".

### 6.2 Ficha del plan (pantalla central)

De arriba abajo:

1. **Cabecera**: emoji, título, estado, fecha y hora en formato humano ("Sábado 13 dic · 14:00").
2. **📍 Lugar oficial** (tarjeta destacada): nombre, dirección, notas y botones **Google Maps / Apple Maps / Waze / Copiar dirección**. Si se ha cambiado recientemente, la etiqueta **"Cambiado hace 2 h"** aparece en ámbar.
3. **📌 Info clave** fijada (chips o lista): pista, código, teléfono, qué llevar…
4. **💬 Grupo de WhatsApp**: botón "Abrir grupo" si está vinculado; si no, "Crear grupo" (solo el organizador).
5. **Asistencia**: avatares agrupados en Van · Un rato · Quizá · No van · Sin responder, más mi botón de respuesta grande. Si hay `max_participants`, el contador "3/4 🎾 falta uno" y la lista de suplentes.
6. **Votaciones abiertas** (si las hay).
7. **Módulos** instalados (tarjetas).
8. **Fotos** (carrusel; visible siempre, destacado después del plan).
9. **Historial** (plegado): eventos del plan.

### 6.3 Lugares e info clave (anti "¿pero a qué sitio era?")

- **Un único lugar oficial**, que se muestra siempre arriba del todo.
- **Añadir lugar** de tres formas:
  - **Pegar un enlace** de Google Maps/Apple Maps → se guarda como `maps_url`, y se intenta extraer el nombre y las coordenadas del propio enlace si es posible.
  - **Escribir nombre y dirección** → los botones de mapa se generan con URLs universales, sin API de pago:
    - Google: `https://www.google.com/maps/search/?api=1&query=<encodeURIComponent(name + ', ' + address)>`
    - Apple: `https://maps.apple.com/?q=<...>`
    - Waze: `https://waze.com/ul?q=<...>&navigate=yes` (o `ll=lat,lng` si hay coordenadas)
  - **Fase 2:** autocompletado con Photon/Nominatim (OpenStreetMap, gratis) y mini mapa estático.
- **Varios lugares propuestos** → votación de lugar (`polls.kind='place'`). Al cerrarla, el ganador pasa a oficial y los demás quedan como "descartados" (tachados y plegados), para que nadie se equivoque.
- **Cambio de lugar oficial o de hora** →
  - `plan_event` `place_changed`/`time_changed`;
  - push a todos: "📍 Cambio de sitio: ahora es en **Bar X**";
  - el organizador ve el botón **"Avisar en el grupo de WhatsApp"** con el mensaje ya redactado (§6.4).
- **Tipos de lugar**: sitio del plan, punto de encuentro, parada (itinerario de viaje) y alojamiento.
- **Info clave**: lista corta y editable de pares etiqueta/valor con icono. Hay sugerencias por plantilla: pádel → "Pista", "Club", "Reservado por"; viaje → "Alojamiento", "Check-in", "Código", "Wifi"; barbacoa → "Timbre", "Aparcamiento".
- Botón **"Copiar resumen del plan"**: genera un texto con fecha, lugar oficial con enlace de mapa e info clave, listo para pegar en cualquier sitio.

### 6.4 WhatsApp: integración cómoda

WhatsApp es el canal de conversación. La app lo complementa. Restricción técnica: WhatsApp **no permite crear grupos ni añadir miembros desde fuera**, así que el flujo es guiado y lo más corto posible.

**A) Crear y vincular el grupo (organizador)**

1. Pulsa **"Crear grupo de WhatsApp"** → la app muestra una hoja con:
   - el **nombre sugerido** del grupo ("🎾 Pádel sáb 13") con botón copiar;
   - un paso a paso de 3 líneas;
   - el botón **"Abrir WhatsApp"** (`whatsapp://` en móvil; si falla, `https://wa.me/`).
2. En WhatsApp, el usuario crea el grupo (puede añadir solo a un par de personas o a nadie si WhatsApp se lo permite; los demás entrarán por enlace) y copia **Info del grupo → Invitar mediante enlace → Copiar enlace**.
3. Al volver a la app (evento `visibilitychange`), la hoja pide **"Pegar enlace del grupo"**: lee el portapapeles con permiso (`navigator.clipboard.readText`) o deja pegarlo a mano. Se valida `^https://chat\.whatsapp\.com/[A-Za-z0-9]+`.
4. Queda guardado en `plans.whatsapp_group_url`. Desde ese momento **todos los participantes** ven "Abrir grupo de WhatsApp" en la ficha, y el enlace va incluido en las invitaciones.

**B) Invitar personas**

- **Al grupo entero / a cualquier chat**: `https://wa.me/?text=<mensaje>` (WhatsApp deja elegir el chat), o Web Share API (`navigator.share`) si está disponible.
- **A una persona con teléfono**: `https://wa.me/<telefono_sin_+>?text=<mensaje con su enlace personal invite_token>`.
- Mensaje de invitación generado (editable antes de enviar):

```
🎾 ¡Plan! Pádel
📅 Sábado 13 dic · 10:00
📍 Club Pádel X → https://maps...
👉 ¿Te apuntas? Responde aquí: https://tacho.app/i/<token>
💬 Grupo: https://chat.whatsapp.com/...
```

**C) Avisos al grupo** (siempre con un toque, el organizador decide si enviarlos):
- Cambio de lugar u hora.
- Fecha fijada tras la votación.
- Recordatorio "mañana es el plan".
- "Falta uno" (deporte).
- Resumen de cuentas al terminar ("Cada uno debe…").

Todos usan la misma función `buildWhatsAppMessage(type, plan)`, con plantillas de texto en `src/lib/whatsapp/messages.ts`.

### 6.5 Invitados sin cuenta

- Ruta pública `/i/[inviteToken]` (personal) y `/p/[shareToken]` (general del plan).
- Muestra la ficha en modo lectura más **"¿Vas?"** con los botones Voy / Voy un rato / Quizá / No voy (y una nota opcional).
- Al responder:
  - si no hay sesión → `supabase.auth.signInAnonymously()`, se pide **solo el nombre** y se vincula a su `plan_participant`;
  - con `/p/` (enlace general) → "¿Quién eres?" (elige su nombre de la lista de invitados pendientes o "Soy nuevo").
- Puede votar, apuntarse a "quién trae qué" y ver fotos.
- Banner suave: "Crea tu cuenta para guardar tus planes" → upgrade de la cuenta anónima (email magic link o Google) sin perder datos.
- Las páginas públicas generan **Open Graph** (título, fecha, lugar, emoji) para que la vista previa en WhatsApp quede bonita.

### 6.6 Asistencia y caídas

- Estados: **Voy**, **Voy un rato** (con nota: "llego tarde", "solo a comer"), **Quizá**, **No voy**, **Sin responder**.
- **Caída** = pasar de `going`/`partial` a `not_going`/`maybe` con el plan confirmado.
  - push a organizadores y participantes que van: **"😢 Tacho se ha caído del plan"**, con estilo de alerta (rojo);
  - evento `participant_dropped` en el historial (con su hora).
  - si hay `max_participants` y suplentes → aviso automático al primer suplente: "¡Hay hueco! ¿Entras?".
- Contador de caídas: se registra siempre, pero **no se muestra en perfiles**. En la fase 3 se usa en el resumen anual con humor ("🏆 Premio Plantón") y cada cuadrilla puede activarlo o no.
- Recordatorio automático a quien no ha respondido, 24 h antes (configurable).

### 6.7 Votaciones

- **Fecha**: el organizador propone N fechas u horas y cada uno marca Sí / Si hace falta / No en cada una. Una cuadrícula visual muestra la mejor opción destacada. Botón "Fijar esta fecha".
- **Lugar**: igual, con lugares (§6.3).
- **Genérica**: "¿Dónde cenamos?", "¿Qué día de playa?"…
- El organizador cierra la votación; al cerrar se generan el evento y el aviso.

### 6.8 Módulo "Quién trae qué"

- Lista de cosas con cantidad y categoría. Sugerencias por plantilla (barbacoa: carbón, hielo, pan, bebida, platos, servilletas…).
- Cada participante pulsa **"Lo llevo yo"** y aparece su avatar. Las cosas sin dueño se ven en ámbar.
- Cualquiera puede añadir cosas.
- Opción "Ya lo tengo ✅" el día del plan.
- Integración con gastos: "He comprado esto por 12 €" → crea un gasto.

### 6.9 Módulo "Gastos"

- Añadir gasto: concepto, importe, quién pagó y entre quién se divide (todos los que van por defecto; también por importes o partes).
- **Balance**: quién debe a quién, con el algoritmo de **mínimo número de transferencias**.
- Marcar "Pagado" (settlement).
- Botón "Enviar resumen al grupo" (WhatsApp).
- Lógica pura en `src/lib/expenses/` **con tests unitarios** (redondeos al céntimo: el céntimo sobrante se asigna de forma determinista).

### 6.10 Módulo "Ruleta"

- "¿Quién va a por la bebida?", "¿Quién conduce?", "¿Quién paga la ronda?", "Equipos".
- Candidatos: los que van (editable).
- Animación de ruleta divertida (~3 s), resultado guardado con su semilla para que nadie diga que hubo trampa. El historial muestra todos los sorteos.
- Variante **equipos**: reparte en N equipos al azar (deporte).
- El resultado se puede compartir en WhatsApp.

### 6.11 Módulo "Amigo invisible"

- Configurar el presupuesto, la fecha de entrega y las **exclusiones** (parejas que no pueden tocarse).
- Cada participante escribe su **lista de deseos**.
- El organizador pulsa "Sortear" → RPC `SECURITY DEFINER` que genera un emparejamiento válido (permutación sin puntos fijos que respete las exclusiones; reintentos con límite y error claro si es imposible).
- Cada uno ve **solo** a quién le regala y la lista de deseos de esa persona, con un efecto de "rasca para descubrir".
- Ni el organizador puede ver el reparto completo.
- Tests unitarios del algoritmo.

### 6.12 Fotos y diario

- Cualquier participante sube fotos al plan (se comprimen en cliente a ~1600 px, WebP/JPEG). Se guardan en el bucket privado `plan-photos` y se sirven con URL firmada.
- Al terminar el plan, una notificación: **"¿Qué tal fue el pádel? 📸 Sube alguna foto"**.
- **Diario** (pestaña): mis planes pasados en lista cronológica con foto de portada.
- **Valoración privada**: 5 caras más etiquetas rápidas ("risas", "buena conversación", "desconecté", "me cargó las pilas", "me dejó cansado") y una nota.
- **"Hace un año…"**: tarjeta en Inicio cuando hay un recuerdo (fase 2).

### 6.13 Personas y cuadrillas

- **Cuadrillas**: crear, invitar con enlace, emoji y nombre. "Nuevo plan con los del pádel" en dos toques.
- **Ficha de persona** (solo para mí): planes juntos este año, último plan, tipos de plan que hacemos y la media de **mis** valoraciones de esos planes. Nunca se muestra a la otra persona.
- **Frecuencia deseada** (fase 2): "Quiero ver a X cada 2 semanas" → aviso suave: "¿Te apetece ver a X? Hace un mes 🙂".

### 6.14 Notificaciones (Web Push)

| Evento | A quién | Tono |
|---|---|---|
| Invitación a plan | invitado | normal |
| Alguien se cae | organizadores y los que van | **alerta roja 😢** |
| Cambio de lugar u hora | participantes que no han dicho "no" | **importante 📍** |
| Fecha fijada | participantes | normal |
| Recordatorio 24 h / 2 h antes | los que van | normal |
| Sin responder (24 h antes) | pendientes | suave |
| Hueco libre | suplentes | normal |
| Plan terminado → "¿Qué tal fue?" | los que fueron | suave |
| Amigo invisible sorteado | participantes | normal |

Implementación: un trigger en `plan_events` (o una server action tras insertar el evento) llama a la Edge Function `send-push`, que envía con `web-push` a las `push_subscriptions` de los destinatarios, respetando `notification_prefs`. Los recordatorios programados usan **Supabase Cron (pg_cron)** cada 15 min.

### 6.15 "Me apetece…" (fase 2)

Un plan espontáneo, sin compromiso: "🍺 Me apetece una caña hoy sobre las 14h por el centro" → se lanza a una cuadrilla, cada uno responde "Me apunto" y, si se apuntan ≥ 2, se convierte en un plan confirmado. Caduca solo a las pocas horas.

### 6.16 Family points (fase 3)

Privado o compartido con la pareja. Lleva un saldo de puntos: se suman con tareas o tiempos de cuidado ("me quedo con los niños el sábado") y se gastan en planes (cada plantilla tiene un coste sugerido y editable). Al responder "Voy" se ve: "Este plan: ~3 FP · tienes 5 🙂". Sin juicio, solo como ayuda para negociar.

---

## 7. Pantallas y navegación

**Móvil (< 768 px):** barra inferior con 4 pestañas y un botón central **+**:

```
[ Inicio ]  [ Diario ]  ( + )  [ Personas ]  [ Perfil ]
```

**Tablet y PC (≥ 768 px):** barra lateral izquierda con el logo y la mascota pequeña arriba, las mismas secciones y el botón "Nuevo plan" destacado. El contenido va centrado con un ancho máximo cómodo de leer.
- **Inicio en PC:** columna principal con los próximos planes y una columna lateral con pendientes de responder y votaciones abiertas.
- **Ficha del plan en PC:** dos columnas. A la izquierda, cabecera, lugar oficial, info clave, asistencia y votaciones; a la derecha, módulos y fotos.
- Atajos de teclado básicos en PC: `N` nuevo plan, `/` buscar, `Esc` cerrar.
- La PWA es instalable también en escritorio (Chrome/Edge): se abre en su propia ventana.

- **Inicio**: pendientes de responder (arriba, destacados), próximos planes en tarjetas con fecha, lugar oficial y asistencia, votaciones abiertas y, en la fase 2, "Me apetece…" y "Hace un año…".
- **+**: crear plan (§6.1).
- **Ficha del plan**: §6.2.
- **Diario**: planes pasados, fotos y valoraciones; filtros por persona, cuadrilla y tipo.
- **Personas**: cuadrillas y personas frecuentes; ficha de persona.
- **Perfil**: nombre, avatar, teléfono, notificaciones, instalar app (guía iOS) y cerrar sesión.
- **Rutas públicas**: `/i/[token]`, `/p/[token]`, `/c/[token]` (unirse a una cuadrilla).

### Estilo visual

- Cálido, alegre y con guiños sevillanos y trianeros, sin caer en el tópico: fondo crema o albero claro, color principal **naranja atardecer sobre el Guadalquivir**, acento **azul azulejo de Triana**, verde para "voy", ámbar para "quizá/pendiente" y rojo solo para caídas y alertas.
- Detalles decorativos sutiles: motivos de azulejo en cabeceras o estados vacíos y algún toque de cerámica. Siempre discretos, para que la app sirva a cualquiera.
- La mascota Tacho (§1b) es el elemento con más personalidad; el resto de la UI es limpia.
- Bordes redondeados generosos (`rounded-2xl`), tarjetas con sombra suave y emojis como iconografía principal de los planes.
- Tipografía legible (Inter o similar), tamaños grandes en los botones de respuesta.
- Modo oscuro desde el principio (tokens de shadcn).
- Microanimaciones: confeti suave al confirmar el plan y la ruleta.
- Estados vacíos con Tacho y la voz de §1b.
- Todo en **español de España**, tuteo, fechas en formato "sáb 13 dic".

---

## 8. Estructura del proyecto

```
tacho/
  CLAUDE.md
  PLAN.md
  supabase/
    migrations/               # SQL versionado (esquema, RLS, funciones, cron)
    functions/send-push/
    seed.sql                  # datos de prueba
  src/
    app/
      (app)/                  # rutas autenticadas: inicio, diario, personas, perfil, plan/[id]
      (public)/i/[token]/  p/[token]/  c/[token]/
      auth/                   # login, callback
      api/                    # route handlers si hacen falta
      manifest.ts
    config/
      app.ts                  # APP_NAME, colores de marca, enlaces
      welcome.ts              # mensaje de bienvenida personalizable (regalo)
    content/
      voice/es.ts             # textos con personalidad de Tacho (arte / normal), §1b
    components/
      ui/                     # shadcn
      tacho/                  # <Tacho pose=… />, <TachoSays />, confeti
      layout/                 # BottomNav (móvil), Sidebar (PC), AppShell responsive
      plan/                   # cabecera, lugar oficial, info clave, asistencia, fotos…
    modules/                  # §5
    lib/
      supabase/               # clientes server/client/middleware, tipos generados
      whatsapp/               # mensajes y deep links
      maps/                   # generación de enlaces de mapas
      expenses/               # cálculo de balances (puro + tests)
      raffle/                 # sorteos (puro + tests)
      secret-santa/           # algoritmo (puro + tests)
      dates/                  # formatos es-ES
      push/
    sw.ts                     # service worker (Serwist)
  public/
    tacho/                    # poses SVG de la mascota
    icons/                    # iconos PWA (192, 512, maskable)
  tests/
    unit/
    e2e/
```

---

## 9. Roadmap por hitos (para Claude Code)

Cada hito termina con: la app arranca, los tests pasan, se despliega en Vercel y existe un checklist de prueba manual en móvil **y en PC**.

### Fase 1 — MVP ("organizar un plan sin caos")

**H0 · Esqueleto**
- Next.js + TS + Tailwind + shadcn + lucide, ESLint/Prettier.
- Proyecto Supabase, clientes SSR (`@supabase/ssr`), middleware de sesión.
- PWA: manifest, iconos, service worker, página offline sencilla. Instalable en móvil y en escritorio.
- `AppShell` responsive: barra inferior en móvil y barra lateral en PC (páginas vacías).
- Tema visual (§7) con tokens claro/oscuro.
- Mascota: componente `<Tacho pose />` con las poses SVG iniciales (versión sencilla) y `src/content/voice/es.ts` con los primeros textos en sus dos niveles de salero.
- Pantalla de bienvenida en la que Tacho se presenta ("¡Hoy es el mejor día de mi vida!").
- Deploy en Vercel con variables de entorno.

**H1 · Auth y perfiles**
- Login con magic link por email y Google. Login anónimo para invitados.
- Onboarding mínimo: nombre y avatar opcional.
- Tabla `profiles` y trigger al crear un usuario.

**H2 · Planes (núcleo)**
- Migraciones: `plans`, `plan_participants`, `plan_events`, con RLS.
- Crear plan en sus dos modos (rápido y "Monta un plan con Tacho", §6.1), todavía sin lugares ni votaciones, y plantillas (solo la metadata).
- Ficha del plan: cabecera, asistencia y respuesta.
- Inicio: próximos planes y pendientes de responder.

**H3 · Lugares e info clave**
- `plan_places` (con índice de lugar oficial único) y `plan_key_info`.
- Tarjeta de lugar oficial con botones de mapas; añadir lugar pegando un enlace o escribiendo nombre y dirección.
- Cambiar el lugar oficial → evento y etiqueta "cambiado hace X".
- "Copiar resumen del plan".

**H4 · Invitaciones y WhatsApp**
- Tokens de invitación, rutas públicas `/i/` y `/p/` con Open Graph.
- Respuesta sin cuenta (anónimo) y vinculación al participante.
- Panel "Invitar": mensaje generado, `wa.me`, Web Share y contactos (Contact Picker con fallback).
- Flujo guiado para crear y vincular el grupo de WhatsApp (§6.4 A) y los botones "Avisar en el grupo".

**H5 · Votaciones**
- `polls`, `poll_options`, `poll_votes`.
- Votación de fecha (cuadrícula) y de lugar, cerrar y fijar.

**H6 · Notificaciones push**
- Suscripción push y guía de instalación en iOS.
- Edge Function `send-push` y preferencias.
- Avisos: invitación, caída (rojo), cambio de lugar u hora, fecha fijada y recordatorios (pg_cron).

**H7 · Módulos base y "Quién trae qué"**
- Registro de módulos, catálogo "+ Añadir al plan" y `plan_modules`.
- Módulo `bring_list` completo, con sugerencias por plantilla.

**H8 · Fotos y diario básico**
- Bucket privado, subida comprimida y carrusel en la ficha.
- Paso automático a `done` y notificación "¿Qué tal fue?".
- Pestaña Diario con la valoración privada (caras y etiquetas).

**H9 · Pulido MVP**
- Estados vacíos, cargas (skeletons), errores amables y modo oscuro.
- Realtime en la ficha (asistencia, lista y lugar se actualizan en directo).
- Tests e2e de los flujos críticos: crear plan → invitar → responder sin cuenta → cambiar lugar → aviso.

### Fase 2 — "La app de la cuadrilla"
- **H10** Gastos (balances, mínimas transferencias, saldar y resumen a WhatsApp).
- **H11** Ruleta y equipos aleatorios.
- **H12** Cuadrillas (crear, unirse por enlace, plan con cuadrilla).
- **H13** Deporte: `max_participants`, suplentes y "falta uno" automático.
- **H14** "Me apetece…" (planes espontáneos).
- **H15** Coches (quién lleva a quién) e itinerario con varias paradas.
- **H16** Autocompletado de direcciones (Photon/Nominatim) y mini mapa.
- **H17** Ficha de persona y frecuencia deseada; "Hace un año…".

### Fase 3 — "Extras con cariño"
- **H18** Amigo invisible.
- **H19** Bote para regalo colectivo y lista de deseos de cumpleaños.
- **H20** Family points.
- **H21** Resumen anual (personal y de cuadrilla, con el "Premio Plantón" opcional).
- **H22** Más módulos: playlist colaborativa, porras, frase del plan, cápsula del tiempo y turnos de ronda.
- **H23** App nativa con Capacitor (contactos en iOS, push nativo) cuando haya cuenta de desarrollador.

---

## 10. Criterios de calidad

- **Mobile-first real**: probar cada hito en un iPhone (Safari) y un Android (Chrome), instalada como PWA.
- **PC de verdad**: probar en Chrome/Edge de escritorio a 1280 px y 1920 px; nada de pantallas de móvil estiradas.
- **La voz de Tacho**: ningún texto con personalidad escrito a mano en componentes; todo en `src/content/voice/`, con sus dos niveles de salero.
- **Accesibilidad**: contraste AA, objetivos táctiles ≥ 44 px, `aria-label` en los botones de icono.
- **Rendimiento**: Lighthouse PWA/Performance ≥ 90 en la ficha pública del plan (es lo que abre la gente desde WhatsApp).
- **Seguridad**: RLS en todas las tablas, tokens no adivinables (≥ 128 bits), sorteos en el servidor y ningún dato privado (valoraciones, amigo invisible) expuesto por API.
- **Privacidad**: sin analítica de terceros en el MVP. Teléfonos solo visibles para el organizador del plan.
- **Lógica crítica con tests**: repartos de gastos, sorteos, amigo invisible, transiciones de estado del plan y detección de caídas.

---

## 11. El toque de regalo 🎁

- Primer arranque con una **pantalla de bienvenida personalizable** (`src/config/welcome.ts`): mensaje del creador al destinatario.
- Posibilidad de dejar **precargado un primer plan** compartido entre el creador y el destinatario (con foto), para que la app no empiece vacía.
- Créditos en Perfil → "Hecho con cariño por Edu".
- La mascota lleva el nombre y la frase de Tacho, el amigo para quien nace la app. La app sigue siendo para cualquier grupo de amigos.

---

## 12. Ideas de otras apps — PENDIENTES DE DECIDIR

> ⚠️ **Claude Code: no implementes nada de esta sección** hasta que Edu la apruebe y la mueva al roadmap (§9).

Revisión del 4 dic 2026 de apps parecidas (varias llamadas "Planazo"). Abajo, lo que hacen y Tacho no tiene todavía, con una recomendación orientativa.

| # | Funcionalidad | Visto en | Recomendación |
|---|---|---|---|
| 1 | **Calculadora de fiesta**: según tipo de evento, adultos, niños, horas, calor y % que no bebe, calcula bebida, hielo, comida, menaje, presupuesto y coste por persona; las cifras se pueden editar a mano | planazo.sbs | ✅ Sí, como módulo para barbacoa, cumpleaños y fiesta. Encaja con "quién trae qué" |
| 2 | **Reglas de raciones** (hielo por persona, gramos de carne por adulto, piezas de aperitivo) con consejos | planazo.sbs | ✅ Sí, dentro de la calculadora |
| 3 | **Lista de la compra** con casillas grandes, lo cogido baja al final, barra de progreso y envío como texto | planazo.sbs | ✅ Sí, como modo "en el súper" de "quién trae qué" |
| 4 | **Checklist con tareas por fechas relativas** (1 semana antes, 3 días, víspera, mismo día), vencidas en rojo y las de hoy en Inicio | planazo.sbs | ✅ Sí para viajes, cumpleaños y fiestas grandes |
| 5 | **Horario del evento** (franjas ajustables de 15 min) con plantillas, incluidas Nochevieja y San Juan | planazo.sbs | 🤔 Quizá; útil en viajes (itinerario) y fiestas largas |
| 6 | **Notas post-evento** ("qué faltó / qué sobró") | planazo.sbs | ✅ Sí, muy barato y útil para repetir planes |
| 7 | **Duplicar un plan pasado** | planazo.sbs | ✅ Sí, muy barato ("repetir plan") |
| 8 | **Añadir al calendario del móvil** (.ics) | planazo.sbs | ✅ Sí, muy barato |
| 9 | **Funciona sin conexión** | planazo.sbs | 🤔 Parcial: ver la ficha del plan sin conexión sí; editar sin conexión, no |
| 10 | **Confirmación automática** cuando N personas pueden el mismo día | planazo.me | ✅ Sí, encaja con la votación de fecha |
| 11 | **Lista de espera** cuando el plan está completo | planazo.me | ✅ Ya previsto (suplentes, H13) |
| 12 | **Montaje guiado por preguntas** (~20 s) | planazo.me | ✅ Ya incluido: "Monta un plan con Tacho" |
| 13 | **Ver a qué planes se apuntan tus amigos** (feed de amigos) | planazoco.ar | 🤔 Quizá más adelante: "planes abiertos de mis cuadrillas" |
| 14 | **Descubrir eventos y locales cercanos** por intereses | planazoco.ar, getplanazo.es, plannazo.es | ❌ No por ahora: es otro producto (agenda de ocio pública) |
| 15 | **Filtrar planes por "mood"** de la noche | plannazo.es | 🤔 Versión mini: un banco de ideas de planes por ánimo ("tranqui", "fiesta", "deporte") |
| 16 | **Comprar entradas, QR en la puerta, reservar mesa** | planazoco.ar | ❌ No (requiere acuerdos con locales y pagos) |
| 17 | **Seguir locales y reseñas** | planazoco.ar | 🤔 Versión privada: "sitios favoritos de la cuadrilla" con valoraciones propias |
| 18 | **Planes públicos para conocer gente** con tus mismos gustos | getplanazo.es, Truemeet | ❌ No: Tacho es para tu gente, no para conocer desconocidos |
| 19 | **Chats efímeros** que se borran tras el plan | Truemeet | ❌ No: el chat es WhatsApp |
| 20 | **Gamificación**: puntos, medallas, logros | Truemeet | ✅ Sí, en clave Tacho: logros con humor ("Rey del lote", "Nunca falla", "10 planes con la misma cuadrilla"), sin rankings entre amigos |
| 21 | **Sitios gratis o por presupuesto** al crear un plan | Truemeet | 🤔 Quizá: campo opcional de presupuesto por persona en el plan |
| 22 | **Uso sin cuentas** ni para el organizador | somosplanazo.app | 🤔 Ya hay invitados sin cuenta; organizar sin cuenta (con cuenta anónima) podría bajar barreras |
