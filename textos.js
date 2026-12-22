// Textos de Faro. Los usan la app (index.html) y el envío de avisos (avisos/enviar.mjs).
// Voz: uno mismo hablándose, informal, sin vueltas. Cada lista se elige al azar para que cambie.

export default {
  saludo: {
    manana: ["Buen día. Una cosa a la vez.", "Arrancá despacio. El celu puede esperar.", "Buen día. Hoy, cumplí tu palabra.", "Mañana nueva. Volvé a tu centro."],
    trabajo: ["Ahora es trabajo. Faro espera.", "Hacé tu tarea. A la tarde nos vemos.", "Horario de laburo. Después hablamos."],
    tarde: ["Che, ¿qué elegís para esta tarde?", "Llegaste. Antes de la compu, algo que te haga bien.", "La tarde es tuya. ¿Qué hacés con ella?", "Llegaste. Sacate el día de encima.", "Che, ¿qué tenés ganas de hacer de verdad?", "Tarde libre. Nada de piloto automático."],
    noche: ["Se hace de noche. Despacio.", "Bajá un cambio, che.", "La noche es para descansar.", "Ya está, el día está hecho. Retirate.", "Noche tranquila. La paz es la mejor compañía."],
    madrugada: ["Ya es tarde. A dormir, que mañana te lo agradecés.", "Horizontal y sin celu. Ya sabés.", "Ahora dormís. Mañana ves."]
  },

  // Avisos que llegan al celular. Se leen con la pantalla bloqueada: nada personal.
  aviso: {
    tarde: [
      "Che, ¿estás enchufado a YouTube? Acordate que te cansa después. A lo sumo, descansá.",
      "¿Esto que estás mirando lo elegiste vos o te eligió a vos?",
      "El piano está ahí. Una pieza y después ves.",
      "Diez minutos de trompeta antes de las nueve. Dale.",
      "¿Hace cuánto estás en la pantalla? Pará un toque.",
      "¿Estás cansado? Podés simplemente meditar. Siempre te hace bien, ¿te acordás?",
      "Salí a caminar un rato. Sin destino.",
      "Agarrá el diario. Tres líneas, nada más.",
      "¿Esto te está dando algo o te está sacando?",
      "Soltá el chupete digital. Los primeros minutos son incómodos, después pasa.",
      "Che, ¿cómo venís? Fijate qué tenés ganas de hacer de verdad.",
      "¿Ruido o algo que elegiste? Fijate.",
      "Mucho afilar el hacha hoy. ¿Y si cortás un poco de madera?",
      "Una vida más real está a un paso: dejá el celu en la mesa.",
      "¿Y el libro? Diez páginas.",
      "Si estás scrolleando sin ganas, cortala. No pasa nada.",
      "Cinco minutos de silencio. Nada más que eso.",
      "¿Qué harías ahora si no hubiera pantallas?",
      "Mirá alrededor. Tenés suficiente. Respirá.",
      "Che, levantate un toque. Estirá, tomá agua."
    ],
    noche: [
      "Se hace de noche. Cerrá la compu y bajá un cambio.",
      "Hoy el celu duerme afuera de la pieza.",
      "¿Cómo viene la noche? Un capítulo del libro y a dormir.",
      "Pantallas afuera, cuerpo a descansar. Mañana lo agradecés.",
      "Escribí cómo fue el día. Aunque sea una línea.",
      "Acordate: irte a dormir a tiempo también es una alegría.",
      "Cumplí tu palabra con vos mismo. Esta noche, descanso.",
      "¿Estás cansado? Meditá cinco minutos acostado y listo.",
      "Regla de siempre: horizontal, sin celu.",
      "Dejá el libro en la almohada. Que sea lo último que toques.",
      "Lo que te preocupa, al cuaderno. Ahora dormís, mañana ves.",
      "Che, ya está. El día está hecho. Retirate.",
      "Piano bajito hasta las diez, si tenés ganas. Después, a la cama.",
      "La noche no necesita ruido. Apagá y escuchá el silencio.",
      "Mañana te querés despertar bien. Empieza ahora."
    ]
  },

  // Cuando se abre YouTube (automatización de Atajos).
  youtube: [
    "Che, abriste YouTube. ¿Lo elegiste o fue el dedo solo?",
    "YouTube de nuevo. ¿Qué estás buscando en realidad?",
    "Ojo, que esto te cansa después. ¿Seguro?",
    "¿Diez minutos y cortás? Decidilo ahora."
  ],

  // Botón «!»
  boton: ["Tocaste el botón. Ya estás eligiendo.", "Bien. Viniste acá en vez de allá.", "Pediste una mano. Eso ya es mucho.", "Frenaste. Ese es el paso más difícil."],
  ola: [
    "Es una ola: sube, llega arriba y baja. No hace falta pelearla.",
    "Las ganas son como el agua: vienen y se van. Dejalas pasar.",
    "No tenés que hacer nada con esto. Solo no seguirlo.",
    "Esto dura unos minutos. Vos durás más."
  ],
  pregunta: ["¿Qué te pasa de verdad?", "¿Qué hay debajo de esto?", "¿Qué sentís, posta?"],
  cuerpoTitulo: ["Primero, el cuerpo.", "Moverse antes que pensar.", "Arrancá por acá."],
  cuerpo: ["Salí de la pieza.", "Agua fría en la cara.", "Dejá el celu cargando en otro lado.", "Prendé una luz.", "Tomate un vaso de agua.", "Abrí la ventana y respirá aire.", "Estirá los brazos bien arriba.", "Diez sentadillas, ya.", "Lavate los dientes."],
  respira: ["Los primeros minutos son incómodos. Ya lo sabés: pasan.", "Volvé a tu centro. Nada más.", "Como el agua: blando, sin pelear.", "Solo esta respiración. Después, la otra."],
  animos: {
    cansado: { n: "Cansado", t: ["Es cansancio. Lo que necesitás es dormir, no pantalla.", "Estás cansado. El día ya dio lo que tenía."], o: ["Andate a dormir. El día terminó.", "Meditá cinco minutos, acostado.", "Ducha caliente y a la cama.", "Escuchá un disco tranquilo con los ojos cerrados.", "Leé dos páginas en la cama y apagá."] },
    aburrido: { n: "Aburrido", t: ["Es aburrimiento. Dale algo lindo a la cabeza.", "Aburrido no es lo mismo que vacío. Llenalo con algo tuyo."], o: ["Leé diez páginas.", "Tocá una pieza en el piano.", "Escribí en el diario.", "Notas largas con la trompeta.", "Cociná algo rico.", "Escribí cualquier cosa, sin pensar."] },
    solo: { n: "Solo", t: ["¿Soledad o solitud? Si es soledad, buscá compañía de verdad.", "Te sentís solo. Lo de la pantalla no acompaña."], o: ["Escribile a alguien que querés.", "Llamá a alguien, aunque sea cinco minutos.", "Escribí en el diario lo que sentís.", "Poné un disco que te guste y escuchalo entero."] },
    ansioso: { n: "Ansioso", t: ["Es ansiedad. Primero calmar, después ver.", "La cabeza va rápido. Bajale la velocidad."], o: ["Meditá cinco minutos.", "Escribí todo lo que tenés en la cabeza. Ahora dormís, mañana ves.", "Salí a caminar a la vuelta.", "Ducha, despacio."] },
    angustiado: { n: "Angustiado", t: ["Si hay que llorar, llorá. El agua limpia.", "Algo pesa. Dejalo salir, no lo tapes con ruido."], o: ["Sentate en silencio y dejá que salga.", "Escribí qué te pasa, sin ordenar nada.", "Llamá a alguien que te quiere.", "Meditá, aunque sea cinco minutos."] },
    inquieto: { n: "Inquieto", t: ["Hay energía de más. Sacala con el cuerpo.", "El cuerpo pide moverse. Hacele caso."], o: ["Veinte flexiones o sentadillas.", "Salí a caminar.", "Ducha.", "Ordená una cosa de la casa.", "Estirá diez minutos en el piso."] },
    nose: { n: "No sé", t: ["No pasa nada si no sabés. Elegí una y listo.", "No hace falta entenderlo ahora. Elegí una."], o: ["Leé diez páginas.", "Meditá cinco minutos.", "Escribí en el diario.", "Andate a dormir.", "Salí a caminar a la vuelta."] }
  },
  elegido: ["Dale. Andá a hacerlo.", "Eso. Cerrá Faro y andá.", "Hacé tu tarea, después retirate.", "Buenísimo. Ya está, andá."],
  paso: { t: ["Pasó. Lo hiciste vos.", "Pasó la ola. Bien ahí.", "Pasó. Así de simple."], s: ["Cumpliste tu palabra. Eso construye confianza.", "Como el agua: no peleaste, la dejaste pasar.", "Ahora retirate. No hace falta festejarlo."] },
  nopude: { t: ["Está bien. Seguí.", "Pasó. No te quedes ahí.", "No arrancás de cero."], s: ["El fracaso no existe: es una oportunidad. Mañana el celu duerme afuera.", "Sin culpa, que la culpa no tiene fin. Mañana, otra vez.", "Fijate qué lo hizo fácil y hacelo más difícil mañana."] },

  // Al tocar un aviso
  // Repreguntas del servidor, al rato de haber dicho «lo elegí» o «una peli».
  repregunta: {
    sigue: [
      "¿Seguís con eso? ¿Lo seguís eligiendo?",
      "Che, ¿esto lo seguís eligiendo vos o ya te está llevando?",
      "¿Todavía lo disfrutás o ya es piloto automático?",
      "Pregunta de rutina: ¿seguís eligiendo esto?",
      "¿Cómo viene? ¿Te sigue dando algo?"
    ],
    tarde: [
      "Ya es tarde. ¿Lo seguís eligiendo o es hora de la cama?",
      "¿Seguís? Mirá la hora. Mañana te querés despertar bien.",
      "¿Esto o dormir? Elegí vos."
    ],
    peli: [
      "¿Terminó la peli? ¿Y ahora qué elegís?",
      "Si la peli terminó, no la estires con otra cosa. ¿Qué hacés ahora?"
    ]
  },

  checkin: {
    pregunta: ["¿En qué andás?", "¿Qué estás haciendo ahora?"],
    hiciste: {
      meditar: "¿Meditaste hoy?", escribir: "¿Escribiste hoy?", caminar: "¿Caminaste hoy?",
      leer: "¿Leíste hoy?", piano: "¿Tocaste el piano hoy?", trompeta: "¿Tocaste la trompeta hoy?"
    },
    hecho: ["Bien ahí. Lo de hoy ya está.", "Listo. No tenés nada que demostrar.", "Eso. Si te pinta otro rato, dale. Si no, descansá."],
    elegi: ["Bien ahí. Seguí en eso.", "Eso. Cerrá Faro y seguí."],
    descanso: ["Descansar también vale. Sin culpa.", "Bien. Descansá de verdad, sin pantalla de fondo."],
    eleccion: ["¿Lo elegiste vos o ya es piloto automático?", "¿Lo estás eligiendo o te está llevando?"],
    gusta: ["Disfrutalo, que lo elegiste vos.", "Bien. Es tu rato, disfrutalo sin culpa."],
    // Con el servidor andando: avisa que al rato vuelve a preguntar.
    gustaSigue: ["Disfrutalo, que lo elegiste vos. Al rato te pregunto de nuevo.", "Bien. Es tu rato. En un rato, cuando no te lo esperes, te pregunto otra vez."],
    peli: ["Disfrutá la peli. No te jodo hasta que termine.", "Dale. Una peli se mira entera. Después hablamos."],
    auto: ["Te diste cuenta, que es lo más difícil. Cortá acá.", "Piloto automático. Apagalo: levantate y cambiá de lugar.", "Probá aburrirte dos minutos de verdad. Sin nada. Así empieza la meditación."],
    cansa: ["Cortala. Ya está. ¿Qué te hace bien?", "Cerrá. Los primeros minutos son incómodos, después pasa."]
  },

  // Actividades
  actividad: {
    meditar: ["Sentate. Cerrá los ojos. Cada vez que te vayas, volvé a la respiración.", "Sentate cómodo. Dejá pasar las voces hasta que se cansen.", "Una sola cosa: la respiración. Lo demás, que pase."],
    escribir: ["Agarrá el diario y la lapicera. Escribí sin corregir.", "Cuaderno y lápiz. Bajá lo que tengas en la cabeza.", "Escribí a mano. Una voz a la vez."],
    caminar: ["Salí. Mirá alrededor. Sin apuro, sin destino.", "Caminá a la vuelta. Sin auriculares, si podés.", "Afuera. Que el cuerpo se mueva y la cabeza se acomode."],
    leer: ["Diez páginas. Si te engancha, seguí.", "Agarrá el libro. Un capítulo.", "El libro en la mano, el celu lejos."],
    piano: ["Una pieza, la que tengas ganas.", "Sentate al piano. Tocá algo lindo, sin exigirte.", "Piano: diez minutos y vemos."],
    trompeta: ["Notas largas, diez minutos.", "Trompeta: calentá y tocá algo que te guste.", "Diez minutos de trompeta. Con Fiato, si querés."]
  },
  voy: ["Dale. Cerrá Faro y andá.", "Eso. Hacé tu tarea, después retirate.", "Listo. Nos vemos después.", "Andá. Acá no hay nada más que ver."],
  prompts: [
    "¿Qué te hizo bien hoy?",
    "¿Qué instrucción te das para mañana?",
    "¿Qué asunto del corazón querés ordenar?",
    "¿De qué estás orgulloso?",
    "¿Qué valor querés honrar esta semana?",
    "¿Qué fue incómodo hoy y qué aprendiste?",
    "¿Qué tenés hoy que es suficiente?",
    "¿Qué te está diciendo la voz de adentro?",
    "¿Qué te preocupa? ¿Qué podés hacer mañana con eso?",
    // Las preguntas de «Once preguntas».
    "¿Qué clase de vida querés tener?",
    "¿Con qué te querés obsesionar, sanamente?",
    "¿Qué cosas merecen tu atención constante?",
    "¿A qué te querés aferrar sin soltarlo jamás?",
    "¿Cuándo y cuánto invertís en vos?",
    "¿Cuándo y cuánto invertís en los demás?",
    "¿Qué podés ofrecerle al mundo para que sea un poco más bonito?",
    "¿Cómo querés llegar a viejo?",
    "¿Qué dice tu voz cuando estás a solas?"
  ]
};
