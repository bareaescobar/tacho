# Entrega de Tacho 🎁 — guía y plan final

Fecha: 27 dic 2026. Objetivo: entregar la app a Tacho en unos días, con todo probado.

---

## 1. Lo que haces tú (≈ 30 min)

### 1.1 Publicar la app de Google (para que cualquiera entre con Google)
1. Abre https://console.cloud.google.com y elige el proyecto donde creaste el cliente OAuth.
2. Menú ☰ → **Google Auth Platform** → **Audience** (en algunas cuentas se llama *Pantalla de consentimiento de OAuth*).
3. En **Publishing status: Testing**, pulsa **Publish app** → **Confirm**.
4. Solo pides email y perfil básico, así que Google **no** exige verificación. Puede que salga un aviso de «app no verificada» la primera vez que alguien entra: es normal, se pulsa *Continuar*.
5. Prueba: entra con Google desde una cuenta que no sea la tuya (en una ventana de incógnito).

### 1.2 Correos (enlace mágico) — lo más fácil: Gmail
Ahora mismo los correos de acceso **solo llegan a los miembros de tu equipo de Supabase**. Es una limitación del servicio de correo que trae Supabase. Tacho no recibiría el enlace. La forma más fácil, gratis y sin dominio propio, es mandar los correos con un Gmail:

1. Usa tu Gmail o, mejor, crea uno para la app (p. ej. `tacho.app.planes@gmail.com`), porque será el remitente que vea la gente.
2. Activa la verificación en dos pasos en esa cuenta: https://myaccount.google.com/security
3. Crea una **contraseña de aplicación**: https://myaccount.google.com/apppasswords → nombre «Tacho» → copia las 16 letras. **No la pegues en el chat.**
4. Supabase → tu proyecto → **Authentication → Emails → SMTP Settings** → **Enable custom SMTP**:
   - Sender email: el Gmail · Sender name: `Tacho`
   - Host: `smtp.gmail.com` · Port: `465`
   - Username: el Gmail · Password: la contraseña de aplicación
   - Guardar.
5. **Authentication → Rate Limits** → «Emails sent per hour»: súbelo a `100`.
6. Prueba: cierra sesión y entra con un email que no sea tuyo.

Gmail permite unos 500 correos al día: de sobra para Tacho y sus amigos. La mayoría entrará con Google de todas formas.

### 1.3 Modo pruebas de WhatsApp
✅ **Ya lo he desactivado yo** en tu perfil. Tus mensajes ya no se quedan retenidos.

### 1.4 El plan común precargado
Lo más bonito es que Tacho abra la app y ya tenga un plan contigo:
1. Crea tú el plan desde la app. Una idea: «🎂 Celebrar que Tacho tiene app», con fecha, sitio y la cuadrilla.
2. Entra en el plan → **Añadir al plan → Subir fotos** → sube una foto de los dos.
3. **Invitar → Copiar enlace** y pásamelo (o dime el título del plan). Lo pongo en `src/config/welcome.ts` (`giftInvitePath`).
4. El enlace del regalo es **https://tacho-nine.vercel.app/regalo**: enseña tu dedicatoria con el botón «Abrir mi regalo» y lleva directo a ese plan. Se lo mandas a Tacho (o se lo enseñas en un QR).
5. Al abrirlo, Tacho entra al plan, responde y la app ya tiene vida.

### 1.5 Prueba final con dos móviles (el día antes)
- [ ] Instalar la app en tu móvil y en otro (Android e iPhone si puedes): *Compartir → Añadir a pantalla de inicio*.
- [ ] Activar avisos en los dos.
- [ ] Crear un plan → invitar por WhatsApp → responder desde el otro móvil **sin cuenta**.
- [ ] Cambiar el sitio → comprobar que el otro móvil recibe el aviso.
- [ ] Entrar con Google y con email desde una cuenta nueva.
- [ ] Apuntar un gasto y ver el balance en los dos.
- [ ] Borrar los planes de prueba.

---

## 2. Fase 3 + ideas: ¿cuánto tardo?

Cada hito me lleva entre 1,5 y 4 horas con sus pruebas en los tres dispositivos y el despliegue. **Hoy no da tiempo a terminarlo todo** con la calidad de lo anterior: hacerlo deprisa sería meter fallos justo antes del regalo. Mi propuesta es ir por bloques y priorizar por fechas: **amigo invisible antes de Reyes** y **resumen del año antes de Nochevieja**, que son justo ahora.

| Bloque | Qué | Tiempo aprox. | Cuándo |
|---|---|---|---|
| ✅ **A · Antes de entregar** | E1 dedicatoria en el enlace regalo · E2 guía de primeros pasos · E3 aviso «te han metido en una cuadrilla» · E4 repetir plan · E5 buscador de planes | hecho | 27 dic |
| ✅ **B · De temporada** | H18 amigo invisible · H21 resumen del año (personal y de cuadrilla) | hecho | 27 dic |
| **C · Extras** | H19 bote para regalos y lista de deseos · H20 family points · I1 gasto rápido · I2 deshacer · I3 recordatorios a tu gusto | 6–8 h | Próximos días |
| **D · Más módulos** | H22 playlist, porras, frase del plan, cápsula del tiempo, turnos de ronda | 4–5 h | Después de entregar |
| **E · App nativa** | H23 Capacitor | — | Aparcado: necesita cuenta de desarrollador de Apple (99 €/año) |

En total, unos **3 días de trabajo**. Con los bloques A y B la app está lista para regalar; el resto puede llegar después como «actualizaciones sorpresa», que se instalan solas.

---

## 3. Contactos y cuadrillas compartidas

- **Las cuadrillas ya son compartidas.** Si alguien con cuenta te mete en una, te aparece en *Personas* y ves a todos sus miembros. Lo que falta, y es poco lío (tarea E3):
  - un **aviso**: «Edu te ha metido en la cuadrilla Borrachos 🍻»;
  - poder **salirte** de una cuadrilla en la que te han metido.
  - Además, la gente de la cuadrilla te sale ya como amigo al crear planes.
- **Los contactos (con teléfono) no los compartiría.** Las reglas de la app dicen que los teléfonos solo los ve quien los apuntó, y compartir agendas da problemas de privacidad: cada uno tiene a la gente apuntada con su nombre y no todo el mundo quiere que su número circule. El término medio que propongo: lo compartido es la **cuadrilla** (nombres y cuentas); el **teléfono** sigue siendo de cada uno.

---

## 4. Detalle de las tareas

### Bloque A — antes de entregar
- **E1 · Enlace regalo con dedicatoria.** En `src/config/welcome.ts`, un campo `giftPlanId`. Al abrir la invitación de ese plan por primera vez, sale la dedicatoria y luego el plan.
- **E2 · Primeros pasos.** Tres pantallas cortas la primera vez (crear plan, invitar por WhatsApp, instalar y activar avisos), con la voz de Tacho. Se pueden saltar.
- **E3 · Cuadrillas.** Aviso push al meterte en una cuadrilla y botón «Salir de la cuadrilla».
- **E4 · Repetir plan.** En un plan pasado, «Repetir»: copia título, sitio, gente y herramientas, sin fecha.
- **E5 · Buscador.** Buscar planes por título o sitio en Planes y en el Diario.

### Bloque B — de temporada
- **H18 · Amigo invisible.** Participantes, exclusiones (parejas), presupuesto y fecha. El sorteo se hace en el servidor y cada uno ve solo a quién le toca. Se avisa por WhatsApp y push.
- **H21 · Resumen del año.** Tarjetas tipo historia: planes hechos, sitio estrella, con quién más quedaste, la foto top y el «Premio Plantón» (opcional y en broma). Se puede compartir como imagen.

### Bloque C — extras
- **H19 · Bote y lista de deseos.** Bote para un regalo colectivo, con quién ha puesto y cuánto falta, y lista de deseos en tu perfil.
- **H20 · Family points.** Puntos privados por las tareas de casa o los favores, como estaba en el plan.
- **I1 · Gasto rápido.** Desde la ficha, «Pagué X» en dos toques, repartido entre todos los que van.
- **I2 · Deshacer.** Al borrar algo, un aviso con «Deshacer» durante unos segundos.
- **I3 · Recordatorios a tu gusto.** Elegir cuándo te avisa: el día antes, 2 h antes o nada.

### Bloque D — más módulos (H22)
Playlist colaborativa, porras, frase del plan, cápsula del tiempo y turnos de ronda.

> Las ideas de la §12 del PLAN (lista de la compra, calculadora de fiesta, añadir al calendario del móvil, logros…) siguen pendientes de que las apruebes. Si quieres alguna, dímelo y la meto en un bloque.
