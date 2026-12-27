import type { VoiceLine } from "@/lib/voice/pick";

/**
 * Textos con personalidad de Tacho (PLAN.md §1b).
 * - `arte`: andaluz a tope (por defecto). `normal`: cercano, pero neutro.
 * - 3–5 variantes por momento; se elige una al azar.
 * - "¡Hoy es el mejor día de mi vida!" se reserva para momentos de plan
 *   (y la presentación de Tacho en la bienvenida).
 * Los botones y etiquetas NO van aquí: son claros y neutros.
 */
export const voice = {
  /** Frase de cabecera de Tacho. */
  catchphrase: {
    arte: ["¡Hoy es el mejor día de mi vida!"],
    normal: ["¡Hoy es el mejor día de mi vida!"],
  },

  welcomeIntro: {
    arte: [
      "¡Ey! Soy Tacho, de Triana de toda la vida. Yo me encargo de que no se os escape ni un plan.",
      "¡{Compa}, qué alegría verte! Soy Tacho y aquí montamos los planes sin volvernos locos.",
      "Soy Tacho, de Triana. Tú dime cuándo y dónde, que del resto me encargo yo.",
    ],
    normal: [
      "¡Hola! Soy Tacho. Te ayudo a organizar planes con tu gente sin perder nada por el camino.",
      "¡Hola! Soy Tacho. Aquí cada plan tiene su ficha: cuándo, dónde y quién va.",
      "Soy Tacho. Tú propones el plan y yo me encargo de que nadie se pierda.",
    ],
  },

  welcomeHowItWorks: {
    arte: [
      "Cada plan tiene su ficha: cuándo, dónde, quién va y qué hay que llevar. WhatsApp, pa' la charla.",
      "Aquí está lo importante de cada plan, siempre al día. El cachondeo, en el grupo de WhatsApp.",
      "Se acabó el «¿pero a qué sitio era?». Todo en un sitio y el chat, en WhatsApp.",
    ],
    normal: [
      "Cada plan tiene su ficha: cuándo, dónde, quién va y qué hay que llevar. La conversación sigue en WhatsApp.",
      "Lo importante de cada plan está aquí, siempre actualizado. Para hablar, WhatsApp.",
      "Todo lo del plan en un sitio, y la charla en tu grupo de WhatsApp.",
    ],
  },

  emptyHome: {
    arte: [
      "Aquí no hay ni un plan, {compa}… ¿Una cervecita esta semana? 🍻",
      "Ojú, qué tranquilo está esto. ¿Liamos a alguien para un café? ☕",
      "Ni un plan a la vista… ¡con lo bien que se está en una terraza! 🌞",
      "Esto está más parado que el Guadalquivir en agosto. ¿Montamos algo? 🙌",
    ],
    normal: [
      "Todavía no hay planes. ¿Una cerveza esta semana? 🍻",
      "No tienes planes a la vista. ¿Un café con alguien? ☕",
      "Esto está muy tranquilo. ¿Organizamos algo? 🙌",
    ],
  },

  emptyDiary: {
    arte: [
      "Tu diario está en blanco, pero ya verás qué pronto se llena de recuerdos. 📸",
      "Aquí irán tus planes pasados. De momento, ¡a hacer historia! ✨",
      "Ni un recuerdo todavía, {compa}. Eso lo arreglamos este finde. 😉",
    ],
    normal: [
      "Aquí aparecerán tus planes pasados, con fotos y valoraciones. 📸",
      "Tu diario está vacío por ahora. Cada plan que hagas quedará aquí. ✨",
      "Todavía no hay recuerdos. ¡Ya llegarán! 😉",
    ],
  },

  emptyPeople: {
    arte: [
      "Aquí irá tu gente: los del pádel, los del pueblo, los de siempre. 🫂",
      "¿Y tu cuadrilla, {compa}? Pronto la tendrás aquí bien apañá. 🫂",
      "Con lo que a mí me gusta la gente… ¡esto se va a llenar en nada! 🙌",
    ],
    normal: [
      "Aquí aparecerán tus cuadrillas y las personas con las que más quedas. 🫂",
      "Pronto podrás tener aquí a tu gente agrupada. 🫂",
      "Aquí verás a la gente con la que haces planes. 🙌",
    ],
  },

  comingSoon: {
    arte: [
      "Esto lo estoy preparando con mucho mimo. ¡Prontito, {compa}!",
      "Ojú, aquí todavía estoy pintando las paredes. ¡Ya mismo está!",
      "Un poquito de paciencia, que esto va a quedar de lujo. ✨",
    ],
    normal: [
      "Esta parte está en preparación. ¡Muy pronto!",
      "Estamos terminando esto. ¡Vuelve pronto!",
      "Todavía no está lista, pero llegará muy pronto. ✨",
    ],
  },

  offline: {
    arte: [
      "Ojú, te has quedado sin cobertura. En cuanto vuelva, seguimos.",
      "Sin conexión, {compa}… Esto pasa hasta en los mejores barrios.",
      "Se ha ido Internet. Yo te espero aquí, tranquilo.",
    ],
    normal: [
      "No tienes conexión. En cuanto vuelva, seguimos.",
      "Parece que no hay Internet ahora mismo.",
      "Sin conexión. Inténtalo otra vez en un momento.",
    ],
  },

  genericError: {
    arte: [
      "Ojú, algo ha fallado. ¿Lo intentamos otra vez?",
      "Ay, que se me ha ido el santo al cielo. ¿Probamos de nuevo?",
      "Esto no ha salido como esperaba, {compa}. ¿Otra vez?",
    ],
    normal: [
      "Vaya, algo ha fallado. ¿Lo intentamos otra vez?",
      "Ha ocurrido un error. ¿Probamos de nuevo?",
      "Algo no ha salido bien. Inténtalo otra vez.",
    ],
  },

  notFound: {
    arte: [
      "Por aquí no hay nada, {compa}. ¿Te has perdido por Triana?",
      "Esta página no existe… ¡y mira que he buscado!",
      "Ojú, aquí no hay nada que ver. Volvamos a lo nuestro.",
    ],
    normal: [
      "Esta página no existe.",
      "No hemos encontrado lo que buscas.",
      "Aquí no hay nada. Volvamos al inicio.",
    ],
  },

  loading: {
    arte: [
      "Avisando a la peña…",
      "Buscando sitio en la terraza…",
      "Enfriando las cervezas…",
      "Echándole un ojo al tiempo…",
    ],
    normal: ["Cargando…", "Un momento…", "Preparando todo…"],
  },
  loginIntro: {
    arte: [
      "¡Qué alegría verte por aquí! Entra y nos liamos con algún plan.",
      "Pasa, pasa, que estás en tu casa. ¿Cómo quieres entrar?",
      "Venga, que sin ti el plan no es lo mismo. ¡Entra!",
    ],
    normal: [
      "Entra para ver y organizar tus planes.",
      "Hola de nuevo. ¿Cómo quieres entrar?",
      "Entra y organiza tu próximo plan.",
    ],
  },

  magicLinkSent: {
    arte: [
      "¡Listo! Te he mandado un enlace al correo. Ábrelo desde este mismo móvil y para dentro.",
      "Mira tu correo, {compa}: ahí tienes tu enlace para entrar. Ábrelo en este dispositivo.",
      "Enlace enviado. Si no lo ves, échale un ojo al spam, que a veces se esconde.",
    ],
    normal: [
      "Te hemos enviado un enlace al correo. Ábrelo desde este mismo dispositivo.",
      "Revisa tu correo: ahí tienes el enlace para entrar. Ábrelo en este dispositivo.",
      "Enlace enviado. Si no lo ves, mira en la carpeta de spam.",
    ],
  },

  loginError: {
    arte: [
      "Ojú, ese enlace no ha funcionado. Puede que haya caducado. ¿Te mando otro?",
      "Ay, no he podido dejarte entrar. ¿Lo intentamos otra vez?",
      "Algo se ha torcido al entrar, {compa}. ¿Probamos de nuevo?",
    ],
    normal: [
      "Ese enlace no ha funcionado. Puede que haya caducado. Pide otro.",
      "No hemos podido iniciar sesión. Inténtalo otra vez.",
      "Algo ha fallado al entrar. ¿Probamos de nuevo?",
    ],
  },

  onboardingHello: {
    arte: [
      "¡Bienvenido a la cuadrilla! ¿Cómo te llaman tus amigos?",
      "Antes de nada: ¿cómo te llamo yo, artista?",
      "¡Ya estás dentro! Dime tu nombre, que lo vean tus amigos en los planes.",
    ],
    normal: [
      "¡Ya estás dentro! ¿Cómo te llaman tus amigos?",
      "Para empezar, dinos tu nombre.",
      "Tu nombre es lo que verán tus amigos en los planes.",
    ],
  },

  profileSaved: {
    arte: [
      "¡Guardado! Qué bien te queda.",
      "Hecho, {compa}. ¡Perfil al día!",
      "¡Apañao! Ya está guardado.",
    ],
    normal: ["Guardado.", "Perfil actualizado.", "Cambios guardados."],
  },

  guestUpgrade: {
    arte: [
      "Estás como invitado. Crea tu cuenta y no pierdes ni un plan.",
      "¿Te quedas con nosotros? Crea tu cuenta y guarda tus planes.",
      "Eres invitado de honor, pero con cuenta guardas todo. ¡Anímate!",
    ],
    normal: [
      "Estás como invitado. Crea tu cuenta para guardar tus planes.",
      "Crea tu cuenta para no perder tus planes.",
      "Con una cuenta guardas tus planes en todos tus dispositivos.",
    ],
  },
  // ---- H2 · Crear plan con Tacho (asistente) ----
  wizardWhat: {
    arte: [
      "¿Qué nos liamos, {compa}?",
      "¿Qué te apetece montar hoy?",
      "Venga, ¿qué plan tienes en la cabeza?",
    ],
    normal: [
      "¿Qué plan quieres organizar?",
      "¿Qué te apetece hacer?",
      "Cuéntame, ¿qué plan montamos?",
    ],
  },
  wizardTitle: {
    arte: [
      "¿Y cómo lo llamamos?",
      "Ponle nombre, que luego hay que encontrarlo.",
      "¿Qué título le ponemos?",
    ],
    normal: ["¿Cómo se llama el plan?", "Ponle un título al plan.", "¿Qué título le ponemos?"],
  },
  wizardWhen: {
    arte: [
      "¿Cuándo? Que luego nadie se acuerda.",
      "¿Pa' cuándo lo dejamos?",
      "¿Qué día nos viene bien?",
    ],
    normal: ["¿Cuándo es?", "¿Qué día?", "¿Para cuándo lo dejamos?"],
  },
  wizardTime: {
    arte: [
      "¿Y a qué hora quedamos?",
      "¿A qué hora? Y puntuales, ¿eh?",
      "¿Hora? Si no lo sabes aún, no pasa ná.",
    ],
    normal: [
      "¿A qué hora?",
      "¿Qué hora te viene bien?",
      "¿Hora? Si aún no la sabes, puedes dejarla para luego.",
    ],
  },
  wizardWho: {
    arte: ["¿Quién se viene?", "¿A quién liamos?", "¿Con quién vas? Cuantos más, mejor."],
    normal: ["¿Quién viene?", "¿A quién invitas?", "¿Con quién vas?"],
  },
  wizardReady: {
    arte: [
      "¡Esto pinta de maravilla! ¿Lo creamos?",
      "¡Qué buena pinta! ¿Le damos?",
      "Todo listo, artista. ¿Lo montamos?",
    ],
    normal: [
      "Todo listo. ¿Creamos el plan?",
      "¡Buena pinta! ¿Lo creamos?",
      "Revisa y crea el plan.",
    ],
  },

  // ---- H2 · Ficha del plan y respuestas ----
  rsvpGoing: {
    arte: [
      "¡Olé! Hoy es el mejor día de mi vida.",
      "¡Eso es! Ya cuento contigo.",
      "¡Así me gusta, {compa}!",
    ],
    normal: ["¡Genial! Ya cuento contigo.", "¡Perfecto, apuntado!", "¡Qué bien que vengas!"],
  },
  rsvpMaybe: {
    arte: [
      "Vale, te dejo en el aire… pero no me la líes.",
      "Quizá… pues avísame cuando lo sepas.",
      "Lo apunto como quizá, ¿eh?",
    ],
    normal: [
      "Apuntado como quizá. Avisa cuando lo sepas.",
      "Vale, quizá. Puedes cambiarlo cuando quieras.",
      "Te dejo como quizá.",
    ],
  },
  rsvpNotGoing: {
    arte: [
      "Ojú, qué pena… otra vez será.",
      "Vaya por Dios. ¡La próxima no te escapas!",
      "Te echaremos de menos, {compa}.",
    ],
    normal: ["Qué pena. ¡Otra vez será!", "Vale, apuntado que no vas.", "Te echaremos de menos."],
  },
  planCreated: {
    arte: [
      "¡Hoy es el mejor día de mi vida! Plan creado.",
      "¡Ya está montado! Ahora a liar a la gente.",
      "¡Plan en marcha, {compa}!",
    ],
    normal: ["¡Plan creado!", "Listo, plan creado.", "¡Ya está! Ahora invita a tu gente."],
  },
  emptyPending: {
    arte: [
      "Lo tienes todo respondido. ¡Así da gusto!",
      "Nada pendiente, crack.",
      "Al día, como un reloj.",
    ],
    normal: ["No tienes nada pendiente.", "Todo respondido.", "Estás al día."],
  },
  planNotFound: {
    arte: [
      "Ese plan no lo encuentro, {compa}. Igual no estás invitado o ya no existe.",
      "Ojú, este plan se ha esfumado. ¿Seguro que el enlace está bien?",
      "Aquí no hay plan, {compa}. Pide a quien organiza que te invite.",
    ],
    normal: [
      "No encuentro ese plan. Puede que no estés invitado o que ya no exista.",
      "Este plan no está disponible.",
      "No tienes acceso a este plan. Pide a quien organiza que te invite.",
    ],
  },
  planCancelledBanner: {
    arte: [
      "Ojú… este plan se ha cancelado. ¡Ya montaremos otro!",
      "Plan cancelado, {compa}. Otra vez será, que hay más días que longanizas.",
      "Se ha suspendido el plan. Qué pena, con lo bien que pintaba.",
    ],
    normal: [
      "Este plan se ha cancelado.",
      "Plan cancelado. ¡Ya habrá otro!",
      "Este plan ya no sigue adelante.",
    ],
  },
  planDeleted: {
    arte: [
      "Plan eliminado. Borrón y cuenta nueva.",
      "Hecho, plan borrado. ¿Montamos otro?",
      "Fuera, eliminado. A por el siguiente.",
    ],
    normal: ["Plan eliminado.", "Hecho, el plan se ha eliminado.", "Plan borrado."],
  },
  // ---- H4 · Invitaciones y WhatsApp ----
  inviteHello: {
    arte: [
      "¡Hoy es el mejor día de mi vida! Te han invitado a un plan.",
      "¡{Compa}, que te quieren en este plan! ¿Te vienes?",
      "Mira lo que se está liando… ¿te apuntas?",
    ],
    normal: [
      "Te han invitado a un plan. ¿Te apuntas?",
      "Tienes una invitación. Dinos si vas.",
      "Te invitan a este plan. Responde con un toque.",
    ],
  },
  inviteResponded: {
    arte: [
      "¡Apuntado! Ya sabes dónde está todo: aquí mismo.",
      "¡Ole! Respuesta guardada. Guárdate esta página.",
      "¡Hecho, {compa}! Aquí tienes toda la info del plan.",
    ],
    normal: [
      "Respuesta guardada. Aquí tienes toda la info del plan.",
      "¡Listo! Ya estás en el plan.",
      "Hecho. Guarda esta página para tenerlo todo a mano.",
    ],
  },
  inviteSendHint: {
    arte: [
      "Ahora a liar a la gente: un toque y les llega por WhatsApp.",
      "¿A quién avisamos? Que no se quede nadie fuera.",
      "Mándalo por WhatsApp, que eso vuela.",
    ],
    normal: [
      "Envía la invitación por WhatsApp o compártela como quieras.",
      "Un toque y les llega la invitación por WhatsApp.",
      "Invita a la gente: cada uno responde con su enlace.",
    ],
  },
  // ---- H6 · Avisos ----
  recapIntro: {
    arte: [
      "¡Vaya añito te has pegao, {compa}! Mira, mira…",
      "Ojú, la de planes que hemos liao. ¡Aquí va tu año!",
      "Prepárate, que vienen curvas: ¡tu año en Tacho!",
    ],
    normal: ["Este es tu año en Tacho."],
  },
  recapEmpty: {
    arte: [
      "Este año ha estado tranquilito, {compa}. ¡El que viene lo petamos!",
      "Pocos planes este año… ¡nada que no arregle una cervecita!",
      "Año flojito, pero lo mejor está por venir. ¿Montamos algo?",
    ],
    normal: ["Este año no hay planes que contar todavía."],
  },
  recapPlanton: {
    arte: [
      "Y ojo, que te has caído {n} veces. Aquí no juzgamos… mucho. 😏",
      "{n} plantones este año. ¡Que no se entere tu madre!",
      "Te has bajado del barco {n} veces, {compa}. El año que viene, ¡ni una!",
    ],
    normal: ["Te has caído de {n} planes este año."],
  },
  santaRevealed: {
    arte: [
      "Shhh… esto queda entre tú y yo, {compa}. 🤫",
      "¡Ole! Ni una palabra a nadie, que se chafa la sorpresa.",
      "Calladito, que las paredes oyen. 🤐",
    ],
    normal: ["Es secreto: no se lo cuentes a nadie."],
  },
  searchEmpty: {
    arte: [
      "Ni rastro, {compa}. ¿Lo buscamos con otras palabras?",
      "He mirado debajo de las piedras y nada. Prueba con otra cosa.",
      "Ojú, eso no me suena de ningún plan. ¿Otra palabra?",
    ],
    normal: ["No hay planes que coincidan. Prueba con otras palabras."],
  },
  fpIntro: {
    arte: [
      "Tú te quedas con los niños, yo me voy al fútbol. Esto es pura diplomacia, {compa}.",
      "Aquí se apuntan los favores, sin juicio y sin rencores. Pa negociar mejor que nadie.",
      "Puntitos pa la paz familiar. Lo que se suma, luego se gasta en planes. ¡Ole!",
    ],
    normal: ["Apunta tareas y ratos de cuidado, y gasta los puntos en planes. Solo lo ves tú."],
  },
  firstSteps: {
    arte: [
      "Tres cosillas y lo tienes dominao, {compa}:",
      "Vamos a dejar esto niquelao en un periquete:",
      "Tres pasitos y a disfrutar, {compa}:",
    ],
    normal: ["Tres pasos para empezar:", "Para sacarle partido a la app:"],
  },
  pushNudge: {
    arte: [
      "¿Te aviso si alguien se cae del plan? Que luego no te pille de sorpresa.",
      "Activa los avisos y te chivo los cambios de sitio, {compa}.",
      "Yo te aviso de todo: caídas, cambios y recordatorios. ¿Hace?",
    ],
    normal: [
      "Activa los avisos para enterarte de caídas y cambios.",
      "Recibe avisos de cambios y recordatorios de tus planes.",
      "Con los avisos activados no te pierdes ningún cambio.",
    ],
  },

  /** Ficha de un plan terminado: "¿Qué tal fue?". Aquí sí va la frase de Tacho. */
  howWasIt: {
    arte: [
      "¡Hoy es el mejor día de mi vida! ¿Y el tuyo qué tal fue? Cuéntamelo, que no se lo digo a nadie. 🤫",
      "¿Qué tal fue, {compa}? Esto queda entre tú y yo, palabrita de Triana.",
      "¡Qué arte! ¿Lo pasaste bien? Apúntalo aquí, que solo lo ves tú.",
    ],
    normal: [
      "¿Qué tal fue? Tu valoración es privada: solo la ves tú.",
      "Apunta cómo fue el plan. Nadie más lo verá.",
      "¿Lo pasaste bien? Guárdalo en tu diario privado.",
    ],
  },

  /** Álbum vacío. */
  emptyPhotos: {
    arte: [
      "Ni una foto todavía. ¡Que alguien saque el móvil, por favor! 📸",
      "Aquí van las fotos del plan. Sin fotos no ha pasado, ¿eh?",
      "El álbum está más vacío que la Alameda un lunes. ¡Sube alguna!",
    ],
    normal: [
      "Todavía no hay fotos. Sube las tuyas y las verá todo el plan.",
      "Aquí irán las fotos del plan. ¡Sube la primera!",
      "Comparte tus fotos del plan con los demás.",
    ],
  },
  /** Cuadrilla recién creada: toca invitar. */
  crewCreated: {
    arte: [
      "¡Ya tenéis cuadrilla! Ahora manda el enlace al grupo, que esto sin gente no tiene gracia. 🫂",
      "¡Qué bonita ha quedado! Pásales el enlace y que se vayan apuntando, {compa}.",
      "Cuadrilla montada. Ahora el enlace por WhatsApp y a quedar más que nunca. 🙌",
    ],
    normal: [
      "Cuadrilla creada. Envía el enlace para que se unan.",
      "¡Lista! Comparte el enlace con tu gente para que entren.",
      "Ya está. Invita a los demás con el enlace.",
    ],
  },

  /** Enlace público para unirse a una cuadrilla. */
  crewInviteHello: {
    arte: [
      "¡Te quieren en la cuadrilla! Pulsa y para dentro, que aquí se queda mucho. 🫂",
      "{Compa}, te están esperando. Únete y no te pierdes ni un plan.",
      "¡Ole! Una cuadrilla te ha invitado. ¿Te vienes?",
    ],
    normal: [
      "Te han invitado a una cuadrilla. Únete para ver sus planes.",
      "¿Te unes? Así te enterarás de todos los planes del grupo.",
      "Una cuadrilla te espera. Únete con un toque.",
    ],
  },
  /** Formulario "Me apetece…". */
  cravingIntro: {
    arte: [
      "¿Qué te pide el cuerpo, {compa}? Dilo y a ver quién se apunta. 🍺",
      "Sin agobios: lo lanzas y si alguien se anima, ¡plan al canto!",
      "Una cañita, un paseíto… Tú dilo, que la gente se apunta sola.",
    ],
    normal: [
      "Di qué te apetece y tu cuadrilla podrá apuntarse.",
      "Lánzalo sin compromiso: si alguien se apunta, se convierte en plan.",
      "Un plan rápido para hoy. Si se apunta alguien más, hecho.",
    ],
  },

  /** "Me apetece…" que se ha convertido en plan. */
  cravingBecamePlan: {
    arte: [
      "¡Hoy es el mejor día de mi vida! Ya sois dos o más: esto es un plan. 🎉",
      "¡Ole! Se ha apuntado gente, así que ya tenéis plan. ¡A disfrutar!",
      "Dicho y hecho, {compa}: ya es plan oficial.",
    ],
    normal: [
      "¡Ya es plan! Se ha apuntado gente.",
      "Hecho: con dos personas apuntadas, ya es un plan.",
      "Plan confirmado. ¡Que lo disfrutéis!",
    ],
  },
  /** Frecuencia deseada: aviso suave en Inicio. {name} y {ago}. */
  goalNudge: {
    arte: [
      "¿Te apetece ver a {name}? Hace {ago} 🙂",
      "Oye, que a {name} no lo ves desde hace {ago}. ¿Montamos algo?",
      "{name} te echa de menos, seguro. Hace {ago}, {compa}. 🫶",
    ],
    normal: [
      "¿Te apetece ver a {name}? Hace {ago} 🙂",
      "Hace {ago} que no quedas con {name}.",
      "¿Un plan con {name}? Hace {ago} de la última vez.",
    ],
  },

  /** Frecuencia deseada sin planes todavía. {name}. */
  goalNudgeNever: {
    arte: [
      "¿Te apetece ver a {name}? Todavía no habéis quedado por aquí 🙂",
      "Con {name} aún no hay plan. ¿Lo estrenamos, {compa}?",
      "{name} está esperando su primer plan contigo. 😉",
    ],
    normal: [
      "¿Te apetece ver a {name}? Aún no habéis quedado.",
      "Todavía no tienes planes con {name}.",
      "¿Un primer plan con {name}?",
    ],
  },

  /** Tarjeta "Hace un año…" en Inicio. */
  yearAgo: {
    arte: [
      "¡Hace un año…! Mira qué ratito pasasteis. ✨",
      "Tal día como hoy, hace un año. ¡Qué tiempos, {compa}!",
      "Un recuerdo de hace un año. ¿Repetimos?",
    ],
    normal: ["Hace un año…", "Un recuerdo de hace un año.", "Tal día como hoy, hace un año."],
  },
  cravingLaunched: {
    arte: [
      "¡Lanzado! Mándalo al grupo de la cuadrilla y a ver quién se apunta, {compa}.",
      "¡Ahí va! Compártelo y a ver quién pica.",
      "Ya está en el aire. Pásalo por WhatsApp, que esto vuela.",
    ],
    normal: [
      "Listo. Mándalo al grupo de la cuadrilla.",
      "Compártelo por WhatsApp para que se apunten.",
      "Hecho. Ahora avisa a tu cuadrilla.",
    ],
  },

  /** Avisos tras guardar (toasts). */
  savedToast: {
    arte: [
      "¡Guardado, {compa}! 👌",
      "Apuntadito queda. ✍️",
      "Hecho. Esto ya no se me olvida.",
      "¡Listo! Más claro, agua.",
    ],
    normal: ["Guardado.", "Cambios guardados.", "Listo, guardado."],
  },

  keyInfoSavedToast: {
    arte: [
      "Apuntado en la info clave, {compa}. 📌",
      "Eso ya lo tiene todo el mundo a mano.",
      "¡Fijado! Que luego nadie pregunte.",
    ],
    normal: ["Info clave guardada.", "Añadido a la info clave.", "Guardado en la info clave."],
  },

  removedToast: {
    arte: [
      "Quitado, {compa}. 🧹",
      "Fuera, como si nunca hubiera estado.",
      "Borrado y a otra cosa.",
    ],
    normal: ["Quitado.", "Eliminado.", "Borrado."],
  },

  expenseSavedToast: {
    arte: [
      "Gasto apuntado. Cuentas claras, amistades largas, {compa}. 💶",
      "¡Apuntado! Aquí no se escapa ni un céntimo.",
      "Hecho. Ya sé quién debe a quién.",
    ],
    normal: ["Gasto guardado.", "Gasto añadido.", "Listo, gasto apuntado."],
  },

  debtSettledToast: {
    arte: [
      "¡Saldado! Ya estáis en paz, {compa}. 🤝",
      "Deuda fuera. Así da gusto.",
      "Pagado y apuntado. ¡Qué formalidad!",
    ],
    normal: ["Pago apuntado.", "Deuda saldada.", "Listo, ya está saldado."],
  },

  placeSavedToast: {
    arte: [
      "Sitio apuntado. ¡Que nadie se pierda, {compa}! 📍",
      "¡Ya sabemos dónde! Apuntado.",
      "Lugar guardado. Eso sí es tener las cosas claras.",
    ],
    normal: ["Lugar guardado.", "Sitio añadido al plan.", "Listo, lugar apuntado."],
  },

  peopleAddedToast: {
    arte: [
      "¡Más gente, más arte! Ya están en el plan. 🙌",
      "Apuntados. Ahora mándales el enlace, {compa}.",
      "¡Fichajes nuevos! Invítalos por WhatsApp.",
    ],
    normal: [
      "Personas añadidas. Mándales el enlace.",
      "Añadidos al plan.",
      "Listo. Ahora invítalos por WhatsApp.",
    ],
  },

  memoryUpdatedToast: {
    arte: [
      "Recuerdo apañao. Así sí, {compa}. 📔",
      "Diario al día. ¡Qué bien lo pasasteis!",
      "Corregido. El diario no miente.",
    ],
    normal: ["Recuerdo actualizado.", "Diario actualizado.", "Cambios guardados en el diario."],
  },

  /** Tacho en pequeño en las cabeceras. */
  tipHome: {
    arte: [
      "¿Qué liamos hoy, {compa}?",
      "¿Qué pasa, {compa}? Aquí tienes lo que se cuece.",
      "Buenas, {compa}. Esto es lo que tienes por delante.",
      "Ea, {compa}, a ver qué planes tenemos.",
    ],
    normal: [
      "Estos son tus próximos planes.",
      "Aquí tienes lo que viene.",
      "Hola. Esto es lo que tienes por delante.",
    ],
  },

  tipCalendar: {
    arte: [
      "Toca un día y te cuento qué hay, {compa}.",
      "Los puntitos son planes. ¡A ver cuándo hay hueco!",
      "Aquí se ve si te estás pasando de planes o te falta salir.",
    ],
    normal: [
      "Toca un día para ver sus planes.",
      "Los puntos marcan los días con planes.",
      "Tu mes de un vistazo.",
    ],
  },

  calendarEmptyDay: {
    arte: [
      "Este día está libre como el aire, {compa}.",
      "Nada por aquí. ¿Lo estrenamos?",
      "Día tranquilito. Si te aburres, ya sabes.",
    ],
    normal: ["No hay planes este día.", "Día libre.", "Nada previsto este día."],
  },

  tipDiary: {
    arte: [
      "Aquí guardo lo bien que lo pasáis, {compa}.",
      "Cada plan que acaba se viene a vivir aquí.",
      "Si algo no cuadra, entra en el plan y lo apañamos.",
    ],
    normal: [
      "Tus planes pasados, con sus fotos y notas.",
      "Aquí quedan los planes que ya pasaron.",
      "Puedes corregir cualquier recuerdo desde su plan.",
    ],
  },

  tipPeople: {
    arte: [
      "Tu gente, {compa}. Los de siempre y los que vendrán.",
      "Toca a alguien y te digo cuándo quedasteis por última vez.",
      "Aquí están tus cuadrillas. ¡Que no se enfríen!",
    ],
    normal: [
      "Tus cuadrillas y la gente con la que quedas.",
      "Toca a alguien para ver vuestros planes.",
      "Aquí están tus cuadrillas.",
    ],
  },

  tipProfile: {
    arte: [
      "Tu rincón, {compa}. Cámbialo a tu gusto.",
      "Aquí decides cuánto salero quieres que le ponga.",
      "Todo lo tuyo, bien apañao.",
    ],
    normal: ["Tu cuenta y tus preferencias.", "Cambia tus datos cuando quieras.", "Tus ajustes."],
  },

  tipNewPlan: {
    arte: [
      "Lo justo y necesario, {compa}. El resto, después.",
      "Ponle nombre y día, que lo demás lo vamos viendo.",
      "¡Venga, que esto va a salir redondo!",
    ],
    normal: [
      "Con el qué y el cuándo basta para empezar.",
      "Rellena lo básico; el resto puedes añadirlo luego.",
      "Empieza por lo básico.",
    ],
  },

  tipEditPlan: {
    arte: [
      "Cambia lo que haga falta. Yo aviso a la gente, {compa}.",
      "¿Cambio de planes? Sin drama.",
      "Ajusta lo que quieras y dale a guardar.",
    ],
    normal: [
      "Los cambios se avisan a los invitados.",
      "Cambia lo que necesites y guarda.",
      "Ajusta el plan y guarda.",
    ],
  },

  tipAddPlace: {
    arte: [
      "Busca el sitio y yo me encargo del mapa, {compa}.",
      "¿Dónde nos vemos? Pega el enlace de Maps si lo tienes.",
      "Un buen sitio es medio plan.",
    ],
    normal: [
      "Busca el sitio o pega un enlace de Google Maps.",
      "Añade el sitio y tendréis el mapa a mano.",
      "Elige dónde quedáis.",
    ],
  },

  tipAddPeople: {
    arte: [
      "Elige de tu gente o escribe nombres nuevos, {compa}.",
      "Cuantos más, mejor. Luego les mandas el enlace.",
      "Los que ya conozco salen arriba. ¡Tú eliges!",
    ],
    normal: [
      "Elige personas o escribe nombres nuevos.",
      "Luego podrás mandarles el enlace por WhatsApp.",
      "Añade a quien quieras invitar.",
    ],
  },

  tipModules: {
    arte: [
      "Ponle extras al plan, {compa}: listas, gastos, coches…",
      "Solo lo que haga falta, que tampoco hay que liarse.",
      "Con esto no se escapa ni un euro ni una tortilla.",
    ],
    normal: [
      "Añade solo lo que necesite el plan.",
      "Extras para organizar mejor el plan.",
      "Elige qué añadir al plan.",
    ],
  },

  tipMemory: {
    arte: [
      "Que el recuerdo quede como fue de verdad, {compa}.",
      "¿Al final fue en otro sitio? Lo apañamos.",
      "Corrige lo que haga falta. El diario es tuyo.",
    ],
    normal: [
      "Corrige el título, el sitio o quién fue.",
      "Ajusta el recuerdo para que quede como fue.",
      "Edita los datos del plan pasado.",
    ],
  },

  tipPlanToday: {
    arte: [
      "¡Hoy es el mejor día de mi vida! Que hoy hay plan, {compa}.",
      "¡Es hoy, es hoy! A ponerse guapos.",
      "Hoy toca. ¡No llegues tarde, {compa}!",
    ],
    normal: ["El plan es hoy.", "¡Es hoy!", "Hoy toca este plan."],
  },

  tipPlanSoon: {
    arte: [
      "Queda poquito, {compa}. ¡Qué ganas!",
      "Ya casi está aquí. Mira que no falte nada.",
      "Cuenta atrás activada. 🕺",
    ],
    normal: ["Falta poco para el plan.", "Ya casi es el día.", "El plan está cerca."],
  },

  tipPlanUndecided: {
    arte: [
      "Sin fecha no hay paraíso, {compa}. ¿Que voten el día?",
      "Esto pide una votación de fecha, que si no no quedamos nunca.",
      "¿Cuándo, cuándo? Pregúntaselo a la gente.",
    ],
    normal: [
      "Aún no hay fecha. Puedes hacer una votación.",
      "Falta decidir el día.",
      "Elige fecha o deja que voten.",
    ],
  },

  tipPlanNoPlace: {
    arte: [
      "Falta el sitio, {compa}. ¿Dónde nos vemos?",
      "Sin sitio esto es un plan fantasma. ¡Añade uno!",
      "¿Y dónde es la cosa? Apúntalo arriba.",
    ],
    normal: ["Aún no hay sitio.", "Falta elegir el lugar.", "Añade dónde quedáis."],
  },
  contactSavedToast: {
    arte: [
      "Apuntado en tus amigos, {compa}. 📇",
      "¡Fichado! Ya lo tengo a mano para el próximo plan.",
      "Hecho. Ahora sí que sé a quién escribirle.",
    ],
    normal: ["Contacto guardado.", "Amigo guardado.", "Listo, contacto actualizado."],
  },

  contactsMergedToast: {
    arte: [
      "¡Dos en uno, {compa}! Ya es la misma persona. 🤝",
      "Fusionados. Ni que fueran gemelos.",
      "Juntitos quedan. Así no te lías.",
    ],
    normal: ["Contactos fusionados.", "Ya es un solo contacto.", "Listo, fusionados."],
  },

  tipFriends: {
    arte: [
      "Aquí está tu gente, {compa}. Toca a alguien para apuntarle el WhatsApp.",
      "Si ves a alguien repetido, fusiónalo y listo.",
      "Cuanta más gente apuntada, más rápido montas el siguiente plan.",
    ],
    normal: [
      "Toca a alguien para editar su WhatsApp.",
      "Si alguien sale dos veces, puedes fusionarlo.",
      "Aquí aparece la gente que añades a tus planes.",
    ],
  },

  waTestBlocked: {
    arte: [
      "Quieto parao, {compa}: estás en modo pruebas. Este mensaje no sale. 🧪",
      "Modo pruebas: este lo guardo yo y no lo mando a nadie.",
      "Ojú, casi se escapa. En pruebas solo escribo a los números permitidos.",
    ],
    normal: [
      "Modo pruebas: este mensaje no se envía.",
      "Estás en modo pruebas. WhatsApp no se abre para este número.",
      "Modo pruebas activado: solo se abren los números permitidos.",
    ],
  },
  newPlanRest: {
    arte: [
      "¿Cuándo, dónde y con quién, {compa}? Lo que sepas; lo demás, luego.",
      "Rellena lo que tengas claro. Si no, ¡a crearlo y ya se verá!",
      "Esto va tomando forma. ¿A quién liamos?",
    ],
    normal: [
      "Cuándo, dónde y quién. Todo es opcional.",
      "Completa lo que sepas; lo demás puede esperar.",
      "Añade fecha, sitio y gente si los tienes.",
    ],
  },
} as const satisfies Record<string, VoiceLine>;

export type VoiceKey = keyof typeof voice;
