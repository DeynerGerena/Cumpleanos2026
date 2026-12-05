/* ============================================================================
   config/destinations.js  —  EL ÚNICO ARCHIVO QUE NECESITAS EDITAR

   Cómo funciona la búsqueda del tesoro:
   1. Ella ve la PISTA (clue) de la etapa actual y debe descubrir el lugar.
   2. En el lugar encuentra un CÓDIGO (una nota, una tarjeta, un QR...).
   3. Al escribirlo se desbloquea el capítulo: página del manga + video + mensaje,
      y aparece la pista de la siguiente etapa.

   Los códigos y la contraseña NO se escriben aquí en texto: se guardan como "hash".
   Para generarlos abre  tools/generar-codigos.html  en tu navegador (doble clic),
   escribe tus códigos y pega aquí el resultado en cada campo `codeHash`.
   Si cambias `salt`, debes volver a generar TODOS los hashes.
   ============================================================================ */
window.CONFIG = {
  salt: "kimi-to-no-eien",

  /* Contraseña de entrada. Por defecto: SORPRESA2026  (cámbiala) */
  accessHash: "fb3c7385c26181a60b514c5f1e7b9bc216a8ecb231f32b50c027b6c856ac80e0",
  /* Horas que la sesión queda abierta en su celular antes de pedir la clave otra vez */
  sessionHours: 36,

  site: {
    title: "Una misión para ti",
    japanese: "君との永遠",            // "Kimi to no Eien" = "Eternidad contigo"
    tagline: "Contigo, por siempre",
    homeTitle: "Hoy es tu día",
    loginText: "Hoy escribimos un capítulo nuevo. Esta vez la protagonista eres tú.",
    homeIntro: "Sigue las pistas, encuentra los códigos y descubre cómo sigue nuestra historia."
  },

  map: {
    center: [7.8891, -72.4967],   // Cúcuta (centro aproximado)
    zoom: 12,
    /* true  = el pin de la etapa actual aparece junto con la pista (el mapa ayuda a llegar).
       false = el pin solo aparece al completar la etapa (la pista es un acertijo puro). */
    revealWithClue: true
  },

  /* ---------------------------------------------------------------------------
     ETAPAS. Orden = orden de la aventura. Para cada una:
       title / place     Nombre del capítulo y tipo de lugar.
       clue              Pista que ve ANTES de llegar (qué lugar buscar).
       arrival           Mensaje que lee DESPUÉS de poner el código.
       codeHash          Hash del código (usa tools/generar-codigos.html).
       codeHint         (opcional) ayuda si no encuentra el código.
       locationName      Nombre del lugar (se muestra al revelarse la pista).
       latitude/longitude  Coordenadas decimales reales (ej. 7.9012, -72.5123). null = sin pin.
       sameLocationAs    (opcional) id de otra etapa cuyo punto se reutiliza.
       manga             Página del manga que se desbloquea.
       video / poster    (opcional) video del capítulo. Pon el archivo en assets/videos/.
                         Si el archivo no existe, simplemente no se muestra.
     ------------------------------------------------------------------------ */
  missions: [
    {
      id: 1, kanji: "第一話", title: "Cómo empezó todo", place: "Punto de partida",
      clue: "Toda aventura tiene un primer paso. Hoy empieza donde menos lo esperas: busca la nota que dejé para ti.",
      arrival: "Así comenzó nuestra historia: una noche cualquiera, una mirada y un “mucho gusto”. Hoy comienza otro capítulo.",
      codeHash: "aa502ab5f65daf09d9b25aa68303d35d1b13455c4526a62c5d31f5bf12d4af6b", // INICIO2026
      codeHint: "El código está en la nota de inicio.",
      locationName: "Punto de partida",
      latitude: 7.905422860522624, longitude: -72.49171409750853,
      manga: "assets/images/manga/pagina-1.webp", mangaAlt: "Página 1: cómo nos conocimos en la pista de baile",
      video: "assets/videos/capitulo-1.mp4", poster: null
    },
    {
      id: 2, kanji: "第二話", title: "Una mesa para dos", place: "Almuerzo",
      clue: "Hay lugares donde una conversación se alarga y nadie mira el reloj. Ve a donde podamos compartir algo rico y muchas sonrisas.",
      arrival: "Con buena comida, risas y una conexión que se sentía especial… así fue nuestra primera cita.",
      codeHash: "e334320042f1988f08e2e8f0f267f36dda4e1935b8efe9bb47d481b319e6b0d5", // ALMUERZO
      codeHint: "Pídelo en la mesa o pregúntale a quien te atienda.",
      locationName: "Restaurante del almuerzo",
      latitude: 7.888513857472152, longitude: -72.48965127956306,  
      manga: "assets/images/manga/pagina-2.webp", mangaAlt: "Página 2: nuestra primera cita",
      video: "assets/videos/capitulo-2.mp4", poster: null
    },
    {
      id: 3, kanji: "第三話", title: "Una tarde bonita", place: "Picnic",
      clue: "Ahora toca bajar el ritmo. Busca un lugar al aire libre, con manta, cielo y tiempo para nosotros.",
      arrival: "Compartir la casa, las tareas, las risas… y construir juntos nuestro hogar. Porque contigo, todo es mejor.",
      codeHash: "87d10a34f37e952823fd3db6fdf12199466b3a2b2b4e76e27a84aafd8c91c807", // PICNIC
      codeHint: "Mira dentro de la canasta del picnic.",
      locationName: "Lugar del picnic",
      latitude: 7.833783413720197, longitude: -72.46254563583756, 
      manga: "assets/images/manga/pagina-3.webp", mangaAlt: "Página 3: construyendo nuestro hogar",
      video: "assets/videos/capitulo-3.mp4", poster: null
    },
    {
      id: 4, kanji: "第四話", title: "Un detalle para ti", place: "Sorpresa",
      clue: "Hay algo que quería entregarte. No tienes que ir lejos: busca con atención justo donde estás.",
      arrival: "Cada paso que dimos juntos nos trajo hasta aquí. Esto es solo un pequeño detalle de todo lo que siento.",
      codeHash: "102037f7ba30637867ee1dc77f6cb8c672055aa06b04b0e895057ddd301a196f", // BOLSO
      codeHint: "Está en el bolso.",
      locationName: "El bolso, en el picnic",
      latitude: 7.891199324917529, longitude: -72.4896180894058,
      manga: "assets/images/manga/pagina-4.webp", mangaAlt: "Página 4: hacia nuevos horizontes",
      video: "assets/videos/capitulo-4.mp4", poster: null
    },
    {
      id: 5, kanji: "第五話", title: "La noche continúa", place: "Cena",
      clue: "El día todavía no termina. Arréglate un poco: hay una mesa esperando para la noche.",
      arrival: "Siempre elegimos estar juntos, en cada etapa de la vida. Esta noche lo celebramos.",
      codeHash: "4c18bf4ec63d66abbce87c8cd580a76bda9cc453472f853b4fbab18069ad60b7", // CENA
      codeHint: "Pídelo en el restaurante.",
      locationName: "Restaurante de la cena",
      latitude: 7.90706524992832, longitude: -72.49348697944632,
      manga: "assets/images/manga/pagina-5.webp", mangaAlt: "Página 5: juntos en cada etapa",
      video: "assets/videos/capitulo-5.mp4", poster: null
    },
    {
      id: 6, kanji: "最終話", title: "Nuestro último capítulo", place: "En casa",
      clue: "Último destino. Ese lugar donde todo se siente como en casa. Te espero allí.",
      arrival: "Gracias por vivir este día conmigo. Falta una última pregunta, y es la más importante.",
      codeHash: "713dfd6a2e09bcad97ea240be0eecdfe45d8d33eba5a5a19deb6182a52047296", // CASA
      codeHint: "Te lo diré en persona.",
      locationName: "Casa",
      latitude: 7.9190036351116495, longitude: -72.47597640725576,
      manga: "assets/images/manga/pagina-6.webp", mangaAlt: "Página 6: nuestra historia, una promesa de amor",
      video: "assets/videos/capitulo-6.mp4", poster: null
    }
  ],

  /* Final: aparece al completar todas las etapas */
  finale: {
    question: "¿Aceptas ser mi compañera por el resto de mi vida?",
    yesLabel: "Sí, acepto",
    yesMessage: "Feliz cumpleaños, mi amor. Esta historia apenas empieza."
  },

  /* Canciones: pon los MP3 en assets/audio/. unlockAt = nº de etapas completadas para habilitarla */
  songs: [
    { id: 1, title: "Canción 1", subtitle: "Tu pasado...",   unlockAt: 2, file: "assets/audio/cancion-1.mp3" },
    { id: 2, title: "Canción 2", subtitle: "Una dedicatoria muy especial", unlockAt: 4, file: "assets/audio/cancion-2.mp3" },
    { id: 3, title: "Canción 3", subtitle: "Para cerrar nuestro día",      unlockAt: 6, file: "assets/audio/cancion-3.mp3" }
  ],

  /* Fotos: copia tus fotos a assets/images/fotos/ y añádelas aquí.
     unlockAt = nº de etapas completadas para verla (0 = siempre visible).
     style "manga" las muestra en tinta/sepia y recupera el color al tocarlas; usa "color" para verlas normales. */
  photoStyle: "manga",
  photos: [
    { src: "assets/images/fotos/foto_1.jpeg", caption: "Nuestro primer viaje", unlockAt: 0 },
    { src: "assets/images/fotos/foto_2.jpeg", caption: "Familia modo sele",  unlockAt: 0 },
    { src: "assets/images/fotos/foto_3.jpeg", caption: "Borrachita con cocteles",  unlockAt: 1 },
    { src: "assets/images/fotos/foto_4.jpeg", caption: "De paseo en el tesoro",  unlockAt: 3 },
    { src: "assets/images/fotos/foto_5.jpeg", caption: "La cara que me enamora",  unlockAt: 3 },
    { src: "assets/images/fotos/foto_6.jpeg", caption: "En el huila",  unlockAt: 4 },
    { src: "assets/images/fotos/foto_7.jpeg", caption: "La navidad es mas bella",  unlockAt: 5 },
    { src: "assets/images/fotos/foto_8.jpeg", caption: "Eres mi chocolatico blanco",  unlockAt: 6 },
  ]
};
