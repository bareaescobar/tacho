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
      "¡Quillo, qué alegría verte! Soy Tacho y aquí montamos los planes sin volvernos locos.",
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
      "Aquí no hay ni un plan, quillo… ¿Una cervecita esta semana? 🍻",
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
      "Ni un recuerdo todavía, quillo. Eso lo arreglamos este finde. 😉",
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
      "¿Y tu cuadrilla, quillo? Pronto la tendrás aquí bien apañá. 🫂",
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
      "Esto lo estoy preparando con mucho mimo. ¡Prontito, quillo!",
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
      "Sin conexión, quillo… Esto pasa hasta en los mejores barrios.",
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
      "Esto no ha salido como esperaba, quillo. ¿Otra vez?",
    ],
    normal: [
      "Vaya, algo ha fallado. ¿Lo intentamos otra vez?",
      "Ha ocurrido un error. ¿Probamos de nuevo?",
      "Algo no ha salido bien. Inténtalo otra vez.",
    ],
  },

  notFound: {
    arte: [
      "Por aquí no hay nada, quillo. ¿Te has perdido por Triana?",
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
      "Mira tu correo, quillo: ahí tienes tu enlace para entrar. Ábrelo en este dispositivo.",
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
      "Algo se ha torcido al entrar, quillo. ¿Probamos de nuevo?",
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
      "Hecho, quillo. ¡Perfil al día!",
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
} as const satisfies Record<string, VoiceLine>;

export type VoiceKey = keyof typeof voice;
