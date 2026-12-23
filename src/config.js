// ============================================================
//  GOMITAS OF LOVE — configuración personalizable
//  Cambia aquí textos, colores y ajustes sin tocar el resto.
// ============================================================

import nochebuena from './textos/nochebuena.js';
import barrio from './textos/barrio.js';
import anuncio from './textos/anuncio.js';
import trineo from './textos/trineo.js';

export const CONFIG = {
  // ---------- Textos ----------
  texts: {
    title: 'Gabis Hunger Games',
    subtitle: 'Cinco niveles para la crespita más linda',
    // Menú de niveles
    levels: {
      gomitas: { tag: 'NIVEL 1', name: 'Gomitas of Love', desc: 'para cuando esté brava' },
      pipu: { tag: 'NIVEL 2', name: 'El asesinato de Pipu', desc: 'un caso para la detective' },
      tiempo: { tag: 'NIVEL 3', name: 'Un tiempo para mí', desc: 'para cuando necesite un respiro' },
      trineo: { tag: 'NIVEL 4', name: 'El trineo de Arya', desc: 'para cuando quiera volar' },
      barrio: { tag: 'NIVEL 5', name: 'La Nochebuena de Gabis', desc: 'para cuando todo se vea oscuro' },
      nochebuena: { tag: 'NIVEL 5', name: 'La Nochebuena de Gabis', desc: 'para cuando todo se vea oscuro' }, // la versión de plataformas (guardada)
    },
    menu: 'MENÚ',
    hintKeyboard: 'Mover: ← → o A / D   ·   Saltar: Espacio, W o ↑',
    hintTouch: 'Usa los botones de la pantalla para moverte y saltar',
    // Controles que se ven abajo a la izquierda durante la partida (con teclado).
    // [tecla, para qué]; `pipu` se suma en el nivel 2.
    controls: {
      common: [['← →', 'mover'], ['Espacio', 'saltar'], ['P', 'pausa'], ['M', 'sonido']],
      pipu: [['U', 'linterna UV'], ['E', 'examinar'], ['L', 'libreta'], ['Clic', 'interrogar']],
    },
    // Lo mismo en el teléfono (arriba, debajo del contador): qué hace cada botón.
    controlsTouch: {
      common: [['◀ ▶', 'mover'], ['SALTAR', 'saltar'], ['❚❚', 'pausa']],
      pipu: [['UV', 'linterna'], ['EXAMINAR', 'junto a cada cosa'], ['Libreta', 'teoría y juicio'], ['Toca', 'a un testigo']],
    },
    rotateHint: 'Gira el teléfono: en horizontal se juega más rico',

    // Avisos que aparecen al empezar (uno tras otro)
    intro: [
      'ALERTA: novia brava detectada',
      'Misión de emergencia: encontrar las gomitas',
      'Nivel de peligro: novio en problemas',
    ],

    // Lo que dice ella al recoger cada gomita (en orden)
    pickup: [
      '¿Y esta gomita de dónde salió?',
      'Bueno... una más sí me como.',
      'Error 404: enojo no encontrado.',
      'Ay, no me hagas reír...',
      'NICOLAS!',
    ],

    // Indicador emocional del HUD (uno por cada estado, de 0 gomitas al máximo)
    moods: [
      'Brava nivel volcán',
      'Brava... pero curiosa',
      'Enojo en mantenimiento',
      'Sonrisita traicionera',
      'Derretida de ternura',
      'Enamoradísima',
    ],

    // Lo que dice él en cada punto del nivel donde aparece (en orden)
    npc: [
      '¡Amor! Traje tus gomitas... ¡ven por ellas!',
      '¿Viste? De las que te encantan.',
      '¡Acá arriba! El honguito ayuda.',
      'Esa carita ya casi sonríe...',
      '¡Qué saltos, mi amor!',
    ],

    allGomitas: '¡Todas las gomitas! Ahora ve por él',
    missingOne: 'Te falta 1 gomita, amor. ¡Aquí te espero!',
    missingMany: 'Te faltan {n} gomitas, amor. ¡Aquí te espero!',

    // Escena final
    endingAsk: '¿Ya... ya no estás brava?',
    bigText: 'TE AMO MUCHOOOO',
    endingReply: '¡Yo más! Y sí... guardé más gomitas.',
    finalMessage: 'Gracias por jugar conmigo, mi crespita hermosa',
    finalNote: 'Las gomitas ayudan, pero lo que más quiero es verte feliz.',
    replay: 'VOLVER A JUGAR',

    // ---------- Nivel 2: El asesinato de Pipu ----------
    pipu: {
      intro: [
        'CASO 001: el asesinato de Pipu',
        'Víctima: pingüino de peluche, chiquito y gordito',
        'Detective a cargo: Gabis. Asistente: Arya',
        'Toca o haz clic sobre un sospechoso para interrogarlo',
        'Usa tu linterna: alguien se esconde en la oscuridad',
      ],
      introKeys: 'U: linterna UV   ·   E: examinar   ·   L: libreta',
      cluesLabel: 'Pistas',
      // Texto bajo el contador, según cuántas pistas lleva
      phases: [
        'Sin pistas todavía',
        'Algo huele raro...',
        'Esto se pone interesante',
        'Ya casi lo tengo',
        'Solo falta una pieza',
        'Teoría lista: pide audiencia en la libreta',
      ],
      // Cada pista: nombre, lo que dice ella al encontrarla y lo que anota en la libreta
      clues: {
        pelos: { name: 'Pelitos naranjas', say: 'Pelitos naranjas... interesante.', note: 'Estaban junto a la silueta de tiza. ¿De quién son?' },
        huellas: { name: 'Huellas de patitas', say: '¿Parecen huellas de perrito?', note: 'Salen de la escena del crimen. ¿De perrito?' },
        foto: { name: 'Foto borrosa', say: 'Una foto: alguien de orejas largas.', note: 'Alguien de orejas largas, huyendo en la noche.' },
        babas: { name: 'Charco de babas', say: 'Guácala, babas. Muchas babas.', note: 'Fresquitas. Alguien estuvo aquí hace poco.' },
        envoltorio: { name: 'Envoltorio de gomitas', say: '¡Un paquete de gomitas vacío!', note: 'Un paquete entero, vacío. ¿De quién era?' },
        // Caso ampliado
        recibo: { name: 'Recibo de la tienda', say: 'Un recibo: gomitas, 9:14 pm. Qué hora tan exacta...', note: 'Gomitas compradas a las 9:14 pm (21:14). Al respaldo: «la clave es la hora».' },
        reloj: { name: 'Reloj de la cocina', say: 'El reloj se cayó... y se paró a las 10:47.', note: 'Parado a las 10:47: la hora exacta del apagón.' },
        relleno: { name: 'Relleno blanco', say: '¡¿Destriparon a Pipu?! Ay no, ay no, ay no...', note: 'Relleno regado en la lavandería. ¿Autopsia? ¿Crimen? ¿O una almohada?' },
        migas: { name: 'Migas que brillan', say: 'Migas de gomita fluorescentes... ¡van hacia la camita!', note: 'Con luz UV: rastro de migas de la cocina a la camita de Arya.' },
        pluma: { name: 'Pluma gris', say: 'Una pluma gris adentro de la caja fuerte. Uy.', note: 'Estaba entre las moronas del paquete. Gris, suavecita, de peluche.' },
        'huella-aleta': { name: 'Huella de aleta', say: '¡Una huella de aleta palmeada en la caja!', note: 'Levantada de la caja fuerte. Aleta palmeada de tres deditos.' },
        'huella-cocker': { name: 'Huella de cocker', say: 'Almohadillas de cocker en la ventana. Mmm.', note: 'Levantada de la ventana de la lavandería. Patita de cocker.' },
        'foto-pedazo': { name: 'Foto rota ({n}/4)', say: 'Un pedazo de foto. Faltan más.', note: 'Una foto rota en pedazos. Ármala en la libreta.' },
      },
      unknownClue: '???',
      unknownNote: 'Pista sin encontrar',
      suspects: {
        chif: { name: 'Chif', kind: 'panda rojo' },
        tiana: { name: 'Tiana', kind: 'ovejita en pijama' },
        arya: { name: 'Arya', kind: 'tu fiel asistente' },
        nico: { name: 'Mi bobio', kind: 'el dueño de las gomitas' },
        shadow: { name: 'La sombra', kind: 'figura misteriosa' },
        carino: { name: 'Cariñosito', kind: 'el último que vio a Pipu' },
        pipu: { name: 'Pipu', kind: 'la «víctima»' },
      },
      // Coartadas al interrogarlos
      alibi: {
        chif: 'Yo estaba encima de la cama, acostado con el Cariñosito :(',
        tiana: 'Yo estaba en el piso porque Gabis me tiró contra la pared :(',
        nico: 'Yo solo vine por mis gomitas. Desaparecieron esta noche.',
        carino: 'Yo estaba hablando con Pipu... ¡y de repente desapareció! :(',
      },
      notAsked: 'Sin interrogar. Tócalo o hazle clic en el jardín.',
      // La sombra que huye (resulta ser su bobio buscando sus gomitas)
      shadowLines: ['¿Quién anda ahí?', '¡Otra vez esa sombra!', '¡Alto ahí! ¡Policía de peluches!'],
      shadowNote: 'Huye cada vez que te acercas.',
      nicoReveal: '¡No me acuses! Soy yo, tu bobio. Solo busco mis gomitas...',
      // Notas anónimas clavadas por el jardín
      papers: [
        'Una nota: «No sigas buscando, detective.» La firma una patita.',
        'Otra nota: «El pingüino sabía demasiado... de gomitas.»',
        'Otra más: «Lo que buscas está calientito y arropado.»',
      ],
      // Lo que dicen si vuelves cuando ya tienes todas las pistas
      hint: {
        chif: 'Oye... esa perrita estuvo sentada MUCHO rato en el mismo sitio.',
        tiana: 'Beee... ¿y quién más tiene orejas largas por aquí?',
      },
      aryaWhistle: '(aullido inocente)',
      aryaGuard: '¡Guau! (aquí no hay nada que ver)',
      revealed: '¿Y eso que estaba tapando Arya?',
      allClues: '¡Todas las pistas! Abre la libreta y acusa',
      // Tablero de acusación
      notesTitle: 'LIBRETA DE LA DETECTIVE',
      suspectsTitle: 'SOSPECHOSOS',
      accuse: 'ACUSAR',
      close: 'CERRAR',
      mystery: '???',
      mysteryKind: 'Las pistas no cuadran con nadie...',
      revealBtn: '¿QUIÉN FALTA?',
      needClues: 'Te faltan pistas, detective. Sin pruebas no hay caso.',
      needShadow: 'Falta alguien: aún no sabes quién es la sombra.',
      findShadow: 'Tienes las pistas... pero ¿quién es esa sombra?',
      next: 'Enter o toca para seguir',
      defense: {
        chif: '¡Protesto! Mis orejas son chiquitas y redondas, y la foto muestra orejas largas.',
        tiana: 'Guatafac, mira los pelitos y las huellas.',
        nico: '¡A mí también me robaron! Y yo no dejo pelitos naranjas ni babas.',
        carino: '¡Qué falta de respeto! Soy azul, no naranja. Y yo no babeo.',
      },
      aryaRevealed: 'Naranjita, con patitas, orejas largas y babas... ¡¿ARYA?!',
      // Escena final
      endReact: 'FUE ARIRIA? QUE?', // su reacción al descubrir a la culpable
      endHer1: 'Arya... ¿qué hay en tu camita?',
      endArya1: '(aullido MUY inocente)',
      endHer2: '¡¿PIPU?!',
      endArya2: 'Guau... solo quería tener una almohada como Pipu para dormir :(',
      endPipu: '¡BUUURP!',
      endHim: '¿Y mis gomitas? ¡Era un paquete entero!',
      endArya3: '(aullido otra vez)',
      bigText: 'CASO CERRADO',
      finalMessage: 'Pipu está vivo (y empachado de gomitas)',
      finalNote: 'Arya queda en libertad condicional. Todos pensaron que era un homicidio preterintencional.',
      wrongLabel: 'Acusaciones fallidas',

      // ======== Caso ampliado (lo usa src/case/caso.js y la interfaz del caso) ========
      // Diálogos: listas de [quién, texto]. Quién: her, arya, pipu, chif, tiana, carino, nico.
      // {n} se reemplaza por un número.
      names: { her: 'Gabis', arya: 'Arya', pipu: 'Pipu', chif: 'Chif', tiana: 'Tiana', carino: 'Cariñosito', nico: 'Mi bobio' },
      // Toasts al entrar a cada acto (acts[0] = acto 1)
      acts: [
        { title: 'ACTO I · La escena', sub: 'Inspección técnica a cadáver... de peluche' },
        { title: 'ACTO II · El rastro', sub: 'Llueve. Las huellas no esperan, detective' },
        { title: 'ACTO III · La casa', sub: 'Sin luz. Ojo con pisar a Arya' },
        { title: 'ACTO IV · El veredicto', sub: 'Las migas no mienten' },
      ],
      hud: {
        evidence: 'Evidencias',
        analyzed: 'Analizadas',
        cards: 'Cartas',
        wrong: 'Metidas de pata',
        uv: 'UV',
        examine: 'EXAMINAR',
        notebook: 'LIBRETA',
        examineHint: 'E: examinar',
        uvHint: 'U: linterna UV',
        notebookHint: 'L: libreta',
      },
      uv: {
        on: 'Linterna UV encendida: lo que brilla es pista',
        off: 'Linterna UV apagada',
        blankNote: 'Una hoja en blanco... huele a limón. ¿Tinta invisible?',
        revealed: '¡La tinta brilla con la UV! Hay un poema escrito.',
        marks: 'Marquitas que brillan... alguien pasó por aquí.',
        rain: 'La lluvia está lavando el rastro, ¡apúrate!',
        need: 'Aquí hay algo, pero no se ve. Prueba con la linterna UV.',
        deadEnd: 'Callejón sin salida... pero algo brilla por aquí.',
      },
      // Cadena de custodia
      custody: {
        bagged: 'Evidencia #{n} embalada y rotulada',
        placa: '#{n}',
        already: 'Esa ya está embalada, detective.',
        states: { bagged: 'Embalada', analyzed: 'Analizada', needsLab: 'Requiere lab', missing: 'Sin encontrar' },
        chain: 'Cadena de custodia completa',
        noChain: 'Sin dictamen pericial: pásala por el lab',
      },
      // Estaciones (lo que sale encima al acercarse)
      stations: {
        door: 'Puerta cerrada con llave',
        safe: 'Caja fuerte',
        'print-caja': 'Huellas en la caja fuerte',
        'print-ventana': 'Huellas en la ventana',
        lab: 'Laboratorio de campo',
      },
      // Libreta
      tabs: { evidencias: 'Evidencias', testimonios: 'Testimonios', notas: 'Notas', foto: 'Foto', linea: 'Línea de tiempo', tablero: 'Tablero' },
      libreta: {
        title: 'LIBRETA DE LA DETECTIVE',
        emptyEvidence: 'Sin evidencias todavía. ¡A buscar!',
        emptyTestimony: 'Interroga a los testigos para llenar esto.',
        locked: 'Sin encontrar',
        noteLocked: 'Nota sin encontrar',
        progress: '{found}/{total} evidencias · {analyzed}/{labTotal} analizadas',
        trialReady: '¡Teoría lista! Ya puedes pedir audiencia.',
      },
      buttons: {
        press: 'PRESIONAR',
        present: 'PRESENTAR',
        analyze: 'ANALIZAR',
        validate: 'VALIDAR',
        requestTrial: 'SOLICITAR AUDIENCIA',
        interrogate: 'INTERROGAR',
        close: 'CERRAR',
        back: 'VOLVER',
        next: 'SIGUIENTE',
        flip: 'VOLTEAR',
        rotate: 'GIRAR',
        swap: 'CAMBIAR',
        up: '↑',
        down: '↓',
        examine: 'EXAMINAR',
        uv: 'UV',
        dust: 'ESPOLVOREAR',
        compare: 'COMPARAR',
        open: 'ABRIR',
        clear: 'BORRAR',
        enter: 'OK',
        check: 'COMPROBAR',
        choose: 'ESCOGER',
        cancel: 'CANCELAR',
      },

      // Laboratorio de campo (microscopio)
      lab: {
        title: 'LABORATORIO DE CAMPO',
        intro: 'Escoge una evidencia embalada para el dictamen pericial.',
        empty: 'No hay evidencias pendientes de lab. ¡Qué juiciosa!',
        notAvailable: 'Esa evidencia no es para el microscopio.',
        pick: '¿Qué concluye la perito?',
        done: 'Dictamen pericial listo. Evidencia analizada.',
        items: {
          pelos: {
            look: 'Pelos largos y ondulados, naranja clarito. Huelen a champú de perrito.',
            question: '¿De quién son los pelitos?',
            options: { panda: 'De panda rojo', cocker: 'De cocker spaniel', oveja: 'Lana de ovejita', sintetico: 'Pelo sintético de peluche' },
            ok: 'Largos y ondulados: ¡de cocker! Los del panda rojo son cortos y lisos.',
            wrong: 'Mmm, no. Mira bien el largo y las ondas.',
            result: 'Dictamen: pelo de cocker spaniel (largo y ondulado).',
          },
          babas: {
            look: 'Saliva espesa, con pelitos naranjas y olor a croqueta.',
            question: '¿De qué son las babas?',
            options: { humana: 'Saliva humana (¿de mi bobio?)', caracol: 'Baba de caracol', canina: 'Saliva canina' },
            ok: 'Saliva canina, con olor a croqueta. Guácala... pero es prueba.',
            wrong: 'No cuadra. ¿Qué bicho huele a croqueta?',
            result: 'Dictamen: saliva canina. Huele a croqueta.',
          },
          relleno: {
            look: 'Fibra sintética vieja, amarillenta, con una etiqueta: «almohada, lavar a mano».',
            question: '¿De dónde salió el relleno?',
            options: { pipu: 'De Pipu (¡autopsia!)', almohada: 'De una almohada vieja', nube: 'De una nube que se cayó' },
            ok: '¡Uf! Es de una almohada vieja. Nada de autopsia: Pipu sigue enterito.',
            wrong: 'Calma, detective. Lee la etiqueta otra vez.',
            result: 'Dictamen: relleno de almohada vieja. No hubo autopsia.',
          },
          envoltorio: {
            look: 'El plástico tiene piquetitos en triángulo. Ni un mordisco.',
            question: '¿Qué abrió el paquete?',
            options: { dientes: 'Unos dientes', garras: 'Unas garras', pico: 'Un pico' },
            ok: 'Marcas de pico. Los perritos muerden; los pingüinos picotean.',
            wrong: 'No. Mira la forma de los huequitos.',
            result: 'Dictamen: abierto a picotazos.',
          },
          pluma: {
            look: 'Gris por fuera, blanca por dentro, de tela suavecita. Huele a gomita.',
            question: '¿De quién es la pluma?',
            options: { paloma: 'De una paloma', pinguino: 'De pingüino de peluche', almohada: 'De almohada de plumas' },
            ok: 'Pluma de pingüino de peluche. ¿Qué hacía Pipu en la caja fuerte?',
            wrong: 'Esa no. Es de tela y huele a gomita...',
            result: 'Dictamen: pluma de pingüino de peluche.',
          },
        },
      },

      // Interrogatorios
      interro: {
        title: 'INTERROGATORIO',
        statements: 'Declaraciones',
        hint: 'Presiona para sacar más, o presenta una carta si algo no cuadra.',
        pick: 'Escoge una carta para presentar',
        noCard: 'No tengo esa carta, mejor sigo buscando.',
        alreadyBroken: 'Ya le conté todo lo que sabía, detective.',
        locked: 'Primero hay que desenmascarar a esa sombra.',
        broken: '¡TESTIMONIO ROTO!',
        newCards: 'Cartas nuevas en la libreta',
      },
      witnesses: {
        carino: {
          open: [
            ['carino', 'Hola, detective... estoy muy triste :('],
            ['carino', 'Yo fui el último que vio a Pipu. Estábamos en el jardín.'],
          ],
          again: [['carino', '¿Otra vez, detective? Pregunte, que yo colaboro.']],
          statements: [
            { text: 'A las 10:30 estaba hablando con Pipu en el jardín.', press: [['her', '¿Y de qué hablaban?'], ['carino', 'Cosas de peluches. Secreto profesional.']] },
            {
              text: 'Pipu me dijo que tenía un antojo...',
              press: [['her', '¿Antojo de qué, Cariñosito?'], ['carino', '¡De algo dulce! Se le hacía agua el pico.'], ['her', 'Anotado: el pingüino tenía antojo de dulce.']],
            },
            { text: '¡Y de repente desapareció! Puf, como magia :(', press: [['her', '¿Así no más? ¿Nada raro?'], ['carino', 'Estaba oscurito... no vi nada, lo juro por mi nubecita.']] },
          ],
          broken: [
            ['her', '¡Un momento! Estas huellas salen justo de donde estaban ustedes.'],
            ['carino', 'Ay... ahora que lo dice, oí patitas. Tic, tic, tic.'],
            ['carino', '¡Y una risita de perrito! Je, je, je, así.'],
            ['her', 'Patitas y risita de perrito... qué curioso.'],
          ],
          wrong: [['carino', '¿Y eso qué tiene que ver? Me confunde, detective :(']],
        },
        chif: {
          open: [['chif', 'Detective. Qué sorpresa. Yo no sé nada, no vi nada, no oí nada.']],
          again: [['chif', 'Ush, usted otra vez. Hable con mi abogado... que soy yo.']],
          statements: [
            { text: 'Toda la noche estuve en la cama con el Cariñosito.', press: [['her', '¿Toda la noche? ¿Ni un ratico se paró?'], ['chif', 'Ni para ir al baño. Soy un panda muy juicioso.']] },
            { text: 'Yo no escribí ninguna notita. Ni sé escribir.', press: [['her', '¿Y por qué las notas vienen firmadas con una patita?'], ['chif', 'Todos tenemos patitas, detective. Muchos sospechosos.']] },
            { text: 'Y ese pelito naranja no es mío. Yo soy rojizo.', press: [['her', 'Rojizo... naranja... Guatafac, Chif.'], ['chif', 'Es un tono muy distinto. Pregúntele a un pintor.']] },
          ],
          broken: [
            ['her', '¡Careo! Cariñosito dice que a las 10:30 estaba en el jardín con Pipu.'],
            ['carino', '¡Sí! Chif, yo no estaba en la cama. ¿Con quién estabas tú?'],
            ['chif', '...'],
            ['chif', 'Bueno, bueno. Me levanté por un vasito de agua cuando se fue la luz.'],
            ['chif', 'Vi una colita naranja corriendo... con algo gris en la boca.'],
            ['chif', 'Y sí, las notas las escribí yo. ¡Para protegerla! Es mi clienta... digo, mi amiga.'],
            ['her', 'Encubrimiento y notas anónimas. Anotado, señor panda.'],
          ],
          wrong: [['chif', '¡Ja! Eso no prueba nada. Siguiente pregunta.']],
        },
        tiana: {
          open: [['tiana', 'Beee... hola, detective. Todavía me duele la cabecita.']],
          again: [['tiana', 'Beee. ¿Más preguntas? Bueno, pero rapidito.']],
          statements: [
            { text: 'Yo estaba en el piso porque Gabis me tiró contra la pared :(', press: [['her', 'Ehh... eso fue un accidente. Sigamos.'], ['tiana', 'Beee. Un accidente muy fuerte.']] },
            { text: 'No oí nada en toda la noche, beee.', press: [['her', '¿Nada de nada?'], ['tiana', 'Bueno... algo oí. Pero me da pena decirlo.']] },
            { text: 'Y yo no tengo orejas largas, beee.', press: [['her', '¿Segura, Tiana?'], ['tiana', 'Segurísima. Soy una ovejita normal y corriente.']] },
          ],
          broken: [
            ['her', '¡Objeción, ovejita! En esta foto se ven unas orejas largas.'],
            ['tiana', 'Beee... ¡bueno sí! Es mi pijama de conejo. Pero son de tela, y no son naranjas.'],
            ['tiana', 'Y ya que estamos: a las 11:30 oí un ¡BURP! durísimo en la cocina.'],
            ['her', '¿Un BURP a las 11:30? Eso fue DESPUÉS de que Pipu desapareció...'],
          ],
          wrong: [['tiana', '¿Beee? No entiendo qué me muestra, detective.']],
        },
        nico: {
          open: [
            ['nico', '¡Mi amor! Digo... detective. Yo solo busco mis gomitas.'],
            ['nico', 'Las compré a las 9:14 y las guardé en la caja fuerte de la cocina.'],
          ],
          again: [['nico', '¿Otra vez interrogándome? Te ves linda de detective.']],
          statements: [
            { text: 'Compré un paquete entero a las 9:14 pm. Para ti, obvio.', press: [['her', '¿Para mí? ¿Y por qué escondidas?'], ['nico', 'Para que no te las comieras todas de una, mi crespita.']] },
            { text: 'La clave de la caja... nunca me la acuerdo.', press: [['her', '¿Y entonces cómo la abres?'], ['nico', 'Es la hora en que las compré. Está en el recibo, creo.']] },
            { text: 'Nadie sabía dónde guardé las gomitas.', press: [['her', '¿Nadie, nadie?'], ['nico', 'Nadie. Estaba solito... bueno, con los peluches.']] },
          ],
          broken: [
            ['her', 'Entonces, ¿quién dejó este paquete vacío por ahí, mi bobio?'],
            ['nico', 'Bueno... Pipu me vio guardarlas. Y me vio marcar la clave.'],
            ['nico', 'Pero es un peluche, ¡los peluches no comen!'],
            ['her', 'Eso está por verse.'],
          ],
          wrong: [['nico', '¿Y eso qué es, amor? No entiendo, pero confío en ti.']],
        },
      },
      testimonies: {
        't-carino': { name: 'Cariñosito, 10:30', text: 'A las 10:30 hablaba con Pipu en el jardín. No estaba en la cama.' },
        't-carino-antojo': { name: 'El antojo de Pipu', text: 'Pipu tenía antojo de algo dulce. Se le hacía agua el pico.' },
        't-carino-risita': { name: 'Patitas y risita', text: 'Cuando Pipu desapareció se oyeron patitas y una risita de perrito.' },
        't-chif-vio': { name: 'Lo que vio Chif', text: 'En el apagón vio una colita naranja con algo gris en la boca.' },
        't-tiana-burp': { name: 'El ¡BURP! de las 11:30', text: 'A las 11:30 Tiana oyó un ¡BURP! durísimo en la cocina.' },
        't-nico-compra': { name: 'La compra de mi bobio', text: 'Compró las gomitas a las 9:14 pm y las guardó en la caja fuerte.' },
        't-nico-pipu': { name: 'Pipu lo vio todo', text: 'Pipu vio dónde quedaron las gomitas... y la clave.' },
      },
      facts: {
        'f-chif-notas': { name: 'Las notas eran de Chif', text: 'Chif escribió las notas anónimas para encubrir a alguien.' },
        'f-llave': { name: 'La llave de la casa', text: 'La tenía Chif. Cariñosito mentía (sin querer, pobrecito).' },
        'f-camita': { name: 'CAMITA', text: 'La nota invisible dice CAMITA: «calientito y arropado».' },
        'f-sin-homicidio': { name: 'No hubo homicidio', text: 'Pipu hizo ¡BURP! después de desaparecer: estaba vivo.' },
      },

      // Notas cifradas (las escribió Chif). cipher = lo que se ve; plain = lo que dice.
      notes: [
        {
          title: 'Nota 1 · Letras corridas',
          cipher: 'QR VLJDV EXVFDQGR GHWHFWLYH', // César, desplazamiento 3
          plain: 'NO SIGAS BUSCANDO DETECTIVE',
          found: 'Una nota con letras rarísimas. Firmada con una patita.',
          hint: 'Cada letra se corrió unos puesticos. Gira la ruedita hasta que tenga sentido.',
          solved: '«No sigas buscando, detective.» Uy, alguien está nervioso.',
          wrong: 'Todavía no se entiende nada. Sigue girando.',
        },
        {
          title: 'Nota 2 · Al revés',
          cipher: 'SATIMOG ED ODAISAMED AIBAS ONIUGNIP LE', // espejo
          plain: 'EL PINGUINO SABIA DEMASIADO DE GOMITAS',
          found: 'Otra nota, con las letras al revés. ¿Quién escribe así?',
          hint: 'Está escrita al revés. Mírala en el reflejo del estanque.',
          solved: '«El pingüino sabía demasiado... de gomitas.» ¿Qué sabía Pipu?',
          wrong: 'Así no se lee. Voltéala.',
        },
        {
          title: 'Nota 3 · Tinta invisible',
          // Acróstico: las iniciales dicen C-A-M-I-T-A
          lines: [
            'Calientito y arropado duerme el que buscas,',
            'aunque todos lo lloren con velitas.',
            'Mantita, almohada y un perrito que ronca;',
            'igual de gordito, pero con la panza llena.',
            'Tú sigue las migas que brillan,',
            'ahí termina el misterio, detective.',
          ],
          found: 'Un poema escrito con tinta invisible. Firmado: una patita.',
          hint: 'Lee solo la primera letra de cada verso.',
          placeholder: 'Escribe la palabra',
          solved: 'C-A-M-I-T-A... ¡CAMITA! ¿La camita de quién?',
          wrong: 'Esa no es. Mira las primeras letras.',
        },
      ],

      // Puerta de la casa: «¿quién miente?»
      door: {
        title: '¿QUIÉN MIENTE?',
        locked: 'Cerrada con llave. Alguien de aquí la tiene...',
        question: 'Exactamente UNO miente. ¿Quién tiene la llave de la casa?',
        statements: {
          chif: 'La llave no la tiene Tiana.',
          tiana: 'La tiene Chif.',
          carino: 'La tiene Tiana.',
        },
        ok: [
          ['her', 'Si la tuviera Tiana, mentirían dos. Solo cuadra una: ¡la tienes tú, Chif!'],
          ['chif', 'Ush. Tome su llave, detective.'],
          ['carino', 'Ay, yo me confundí... perdón :('],
        ],
        wrong: [['her', 'Mmm, así mentirían dos. Y solo miente uno.']],
        open: 'La puerta se abrió. Cric...',
      },

      // Caja fuerte de la cocina
      safe: {
        code: '2114', // clave: la hora del recibo (9:14 pm en formato 24 h)
        title: 'CAJA FUERTE',
        prompt: 'Clave de 4 dígitos',
        hint: 'Mi bobio siempre usa la hora de algo... en formato de 24 horas.',
        ok: '¡Clic! Abierta. Adentro: moronas de gomita... y una pluma gris.',
        wrong: 'Bip bip. Clave incorrecta.',
        already: 'Ya está abierta. Vacía, pobre mi bobio.',
      },

      // Dactiloscopia
      prints: {
        title: 'DACTILOSCOPIA',
        surfaces: { caja: 'Puerta de la caja fuerte', ventana: 'Ventana de la lavandería' },
        intro: 'Frota con la brochita para espolvorear y revelar la huella.',
        compare: '¿Con qué ficha coincide?',
        locked: 'Primero hay que abrir la caja fuerte.',
        patterns: {
          garras: 'Garritas finas y curvas',
          pezuna: 'Pezuñita partida en dos',
          liso: 'Pata lisa de peluche: no deja huella',
          cocker: 'Almohadillas redonditas de cocker',
          aleta: 'Aleta palmeada de tres deditos',
          humana: 'Huella humana con espirales',
        },
        look: {
          caja: 'Aparece una huella ancha, palmeada, de tres deditos.',
          ventana: 'Aparecen cuatro almohadillas redonditas y una grande.',
        },
        ok: {
          caja: 'Coincide: aleta palmeada. ¡Es de Pipu!',
          ventana: 'Coincide: patita de cocker. ¡Es de Arya!',
        },
        wrong: 'No coincide. Compara los deditos con calma.',
        already: 'Esta huella ya está levantada y rotulada.',
      },

      // Foto rota (4 pedazos)
      photo: {
        title: 'FOTO ROTA',
        hint: 'Toca dos pedazos para cambiarlos. Toca uno escogido para girarlo.',
        needPieces: 'Faltan pedazos: llevas {n} de 4.',
        ok: '¡Armada! Orejas largas NARANJAS, colita de cocker... y algo gris en la boca.',
        wrong: 'Todavía no cuadra. Mira los bordes.',
        pieces: [
          'Un pedazo de foto: una oreja larga... ¿naranja?',
          'Otro pedazo: una colita moviéndose.',
          '¡Un pedazo! Algo gris y redondito... ¿un pico?',
          'Otro pedazo: unas patitas peludas en el piso.',
        ],
        card: { name: 'Foto armada', text: 'Orejas largas naranjas, colita de cocker y algo gris en la boca.' },
      },

      // Línea de tiempo (5 hechos)
      timeline: {
        title: 'LÍNEA DE TIEMPO',
        hint: 'Ordena los hechos de la noche, del primero al último.',
        need: 'Faltan hechos: sigue investigando ({n}/5).',
        ok: '¡Cuadra! Pipu eructó DESPUÉS de desaparecer... ¡estaba vivo!',
        wrong: 'Mmm, algo está en desorden. Revisa las horas.',
        cards: {
          'tl-914': '9:14 pm · Mi bobio compra gomitas y las guarda en la caja fuerte.',
          'tl-1000': 'Antes de las 10:30 · Alguien rompe una almohada vieja en la lavandería.',
          'tl-1030': '10:30 pm · Cariñosito habla con Pipu en el jardín.',
          'tl-1047': '10:47 pm · Se va la luz. Pipu desaparece.',
          'tl-1130': '11:30 pm · ¡BURP! en la cocina.',
        },
      },

      // Tablero de corcho: teoría del caso
      theory: {
        title: 'TEORÍA DEL CASO',
        hint: 'Llena cada casilla con una carta y valida.',
        charges: { a: 'Caso A · ¿Qué le pasó a Pipu?', b: 'Caso B · ¿Quién se comió las gomitas?' },
        slots: { hecho: 'Hecho', culpable: 'Culpable', movil: 'Móvil', medio: 'Medio', oportunidad: 'Oportunidad', prueba: 'Prueba' },
        hechos: {
          homicidio: 'Homicidio preterintencional',
          rapto: 'Privación de la libertad peluchística',
          solo: 'Se fue solito',
        },
        empty: 'Vacía',
        pick: 'Escoge una carta',
        ok: '¡La teoría del caso cuadra! Ya puedes solicitar audiencia.',
        okNeedShadow: '¡Cuadra! Pero falta saber quién es la sombra.',
        wrong: 'Lo que está en rojo no cuadra, detective.',
      },

      // Juicio: jueza Tiana, defensa Chif, jurado Cariñosito
      trial: {
        title: 'AUDIENCIA',
        roles: { tiana: 'Jueza', chif: 'Defensa', carino: 'Jurado', her: 'Fiscalía' },
        locked: [['tiana', 'Beee. Sin teoría del caso y sin saber quién es la sombra, no hay audiencia.']],
        shout: '¡PROTESTO!',
        open: [
          ['tiana', '¡Orden en la sala! Beee. Se abre la audiencia del caso Pipu.'],
          ['chif', 'La defensa representa a la señorita Arya. Inocente, obvio.'],
          ['carino', 'El jurado está listo. Y un poquito nervioso.'],
          ['her', 'La fiscalía va a demostrar qué pasó esa noche, su señoría.'],
        ],
        inadmissible: [['tiana', '¡Prueba sin cadena de custodia, inadmisible! Pásela por el lab primero.']],
        noCard: [['tiana', 'La fiscalía no tiene esa prueba, beee.']],
        objections: [
          {
            text: 'Sin cuerpo no hay homicidio. ¡Caso cerrado, me voy!',
            ok: [['her', '¡Exacto! No hubo homicidio: Pipu hizo ¡BURP! después de desaparecer.'], ['tiana', 'Se acepta. Pipu estaba vivo. Continúe, fiscal.'], ['chif', 'Ush...']],
            wrong: [['chif', '¿Y eso qué demuestra? Nada. Cero. Ni un pelito.'], ['tiana', 'No le veo relación, fiscal.']],
          },
          {
            text: 'Esos pelitos naranjas son de cualquiera... digo, de Chif no.',
            ok: [['her', 'Dictamen pericial: largos y ondulados. Pelo de cocker.'], ['carino', 'Ohhh...'], ['tiana', 'Se acepta. Un panda rojo no tiene ese pelo.']],
            wrong: [['chif', 'Eso no dice nada de los pelitos, fiscal.'], ['tiana', 'Denegado. Siguiente prueba.']],
          },
          {
            text: 'Nadie vio a Arya llevarse a Pipu. ¡Nadie!',
            ok: [['her', 'Hay prueba de una colita de cocker con algo gris en la boca.'], ['chif', '(sudando) Yo... eh... sin comentarios.'], ['tiana', 'Se acepta.']],
            wrong: [['chif', '¿Ve? Nadie vio nada. ¡Nadie!'], ['tiana', 'Eso no prueba que alguien la viera.']],
          },
          {
            text: '¿Y para qué querría Arya a Pipu, ah? ¿Para qué?',
            ok: [['her', 'Rompió su almohada vieja. ¡Quería una almohada nueva como Pipu!'], ['carino', '¡Qué ternura y qué delito!'], ['tiana', 'Se acepta. Móvil probado.']],
            wrong: [['chif', 'Eso no explica nada. ¡Mi clienta no tiene móvil! Ni celular.'], ['tiana', 'Denegado.']],
          },
          {
            text: 'Arya no sabe abrir cajas fuertes. ¡Tiene patitas!',
            ok: [['her', 'Ella no la abrió: la caja tiene huella de aleta. ¡Fue Pipu!'], ['chif', '¿La... la víctima?'], ['tiana', '¡Orden! Beee. Se acepta.']],
            wrong: [['chif', '¿Ve? Las gomitas siguen siendo un misterio.'], ['tiana', 'Eso no prueba quién abrió la caja.']],
          },
        ],
        where: {
          text: 'Si Pipu está vivo... ¿dónde está?',
          options: { camita: 'En la camita de Arya', estanque: 'En el estanque', cocina: 'En la cocina', cuarto: 'En el cuarto' },
          ok: [['her', '¡En la camita de Arya! Calientito y arropado.'], ['chif', 'No... ¡mi clienta!']],
          noProof: [['tiana', '¿Y con qué prueba lo dice, fiscal? Beee. Busque algo que lo respalde.']],
          wrong: [['chif', '¡Ja! Ahí no hay ningún pingüino.'], ['tiana', 'Fiscal, revise sus pruebas.']],
        },
        verdict: [
          ['tiana', 'El jurado ha decidido. ¿Cariñosito?'],
          ['carino', '¡Culpables! Arya por rapto de peluche y Pipu por hurto de gomitas.'],
          ['tiana', '¡Pum! (mazo) Se expide orden de allanamiento... a la camita.'],
        ],
        warrant: 'ORDEN DE ALLANAMIENTO: camita de Arya. Ejecútese de inmediato.',
      },

      // Sentencia final (escena de CASO CERRADO)
      sentence: {
        title: 'SENTENCIA',
        lines: [
          'Arya: libertad condicional y prohibido cargar peluches en la boca.',
          'Pipu: 100 horas de servicio comunitario como almohada.',
          'Chif: amonestación por encubrimiento y por mala letra.',
          'Mi bobio: comprar más gomitas (y aprenderse la clave).',
        ],
        note: 'Todos pensaron que era un homicidio preterintencional... y era un antojo.',
      },
    },

    // ---------- Nivel 3: Un tiempo para mí ----------
    tiempo: {
      intro: [
        'Nivel 3 · Un tiempo para mí',
        'Hoy el camino es solo tuyo. Ve a tu ritmo.',
        'Por ahí quedaron pedacitos de ti. Recógelos.',
      ],
      piecesLabel: 'Pedacitos de ti',
      dropsLabel: 'Gotitas de color',
      // Indicador del HUD (uno por cada estado, de 0 pedacitos al máximo)
      moods: [
        'Un día gris',
        'Con niebla por dentro',
        'Respirando un poquito mejor',
        'Volviendo a mí',
        'Con color otra vez',
        'En paz conmigo',
      ],
      // Los pedacitos, en el orden en que aparecen en el camino
      pieces: {
        paleta: { name: 'Su paleta', say: 'Mi paleta... ¡hace mucho no pinto nada! Y eso que he tenido ganas.' },
        jazz: { name: 'Un disco de jazz', say: '¿Un disco de jazz? ¡Qué lindo es escuchar música!' },
        baile: { name: 'Una bola de disco', say: 'Una bola de disco... ¡bailar sola en mi cuarto también cuenta!' },
        musica: { name: 'Sus audífonos', say: 'Cualquier canción, a todo volumen. Esa también soy yo.' },
        lienzo: { name: 'Un lienzo en blanco', say: 'Un lienzo en blanco. Puedo pintar lo que quiera, a mi ritmo.' },
      },
      // Lo que dice ella al pisar cada nube gris
      thoughts: [
        'Uff, qué día tan largo.',
        'Tengo la cabeza llena de cosas.',
        'Necesito un respiro.',
      ],
      // Lo que piensa en voz alta al pasar por ciertos sitios (en orden por el camino)
      moments: [
        '¿Quién habrá dejado estos farolitos prendidos?',
        'Hay que subir por esas nubes... despacito.',
        'Allá está él. Me saluda de lejos... y me deja caminar.',
        'La niebla se está levantando.',
        '¡UN MUSHROOM!', // al llegar al honguito, después de los audífonos
        'Otro farolito. Alguien no quiere que me pierda.',
      ],
      missing: 'Siento que todavía me falta algo mío por ahí...',
      allPieces: 'Ya tienes todos tus pedacitos. Sigue hasta el mirador.',
      // Conversación con su reflejo en el lago (se lee en primer plano)
      names: { her: 'Gabis', reflejo: 'Tu reflejo' },
      mirror: [
        ['her', '¿Tú eres... yo?'],
        ['reflejo', 'Soy la parte de ti que se sienta a escucharte.'],
        ['her', 'Siento que todavía tengo mucho por aprender.'],
        ['reflejo', 'Nadie lo sabe todo. Se aprende despacito, y empieza por quererte a ti.'],
        ['her', 'No quiero hacerle daño a nadie.'],
        ['reflejo', 'Eso ya dice mucho de tu corazón. Cuidarte a ti también es cuidar a los demás.'],
        ['her', '¿Se puede querer a alguien y necesitar un rato sola?'],
        ['reflejo', 'No está mal. Querer estar sola y querer a alguien no se contradicen.'],
        ['reflejo', 'Tómate tu tiempo. Aquí voy a estar siempre que te asomes.'],
      ],
      // Escena final en el mirador
      endHer1: 'Desde aquí se ve todo más claro.',
      bigText: 'AMANECIÓ',
      endHer2: '¿Una carta? ...Es de él.',
      letter: {
        to: 'Gabis:',
        body: [
          'No tienes que saber nada del amor todavía. Tómate el tiempo que necesites, para ti y solo para ti.',
          'Pase lo que pase, siempre voy a tener en mi cabeza el recuerdo de una mujer tan hermosa y tan capaz. Y voy a saber que, en algún punto de mi vida, la pude encontrar.',
        ],
        closing: 'Te amo mucho.',
        sign: 'Att. Nicolás',
        button: 'GUARDAR LA CARTA',
      },
      finalMessage: 'Este camino es tuyo, a tu ritmo.',
      finalNote: 'Puedes volver aquí cuando quieras.',
      stay: 'QUEDARME UN RATO MÁS',
    },

    // ---------- Niveles 4 y 5 (Navidad): sus textos están en src/textos/ ----------
    barrio,
    anuncio,
    nochebuena,
    trineo,

    // Interfaz
    gomitasLabel: 'Gomitas',
    heartsLabel: 'Corazoncitos',
    pauseTitle: 'PAUSA',
    restartTitle: '¿Empezar de nuevo?',
    resume: 'CONTINUAR',
    restart: 'REINICIAR',
    soundOn: 'SONIDO: SÍ',
    soundOff: 'SONIDO: NO',
  },

  // ---------- Colores de los personajes ----------
  her: {
    hairDark: '#1f1410',
    hair: '#4b2a1b',
    hairLight: '#b8662e',
    skin: '#dba06c',
    skinShade: '#b97c4c',
    gold: '#ffc83d', // areticos y manillas
    top: '#1d1b22', // top negro
    topShine: '#3a3743',
    pants: '#7d7068', // café tirando a gris
    pantsShade: '#655a53',
    shoes: '#7b1e3a', // tenis color vino
    soles: '#561428', // suela, un vino más oscuro
  },
  him: {
    hair: '#17131c',
    hairLight: '#3a3552',
    skin: '#b5713f',
    skinShade: '#93562c',
    shirt: '#f7f7f7', // camiseta blanca
    shirtShade: '#cfd3dd',
    watch: '#8a8f99', // relojito gris
    pants: '#3a3f5c',
    pantsShade: '#2a2e45',
    shoes: '#ffffff', // tenis blancos
    soles: '#c9cdd8',
  },
  // Arya (cocker), Chif (panda rojo), Tiana (ovejita en pijama de conejo) y Pipu (pingüino)
  arya: { coat: '#e08a3c', ears: '#b8662e', light: '#f8cf9c', nose: '#3a2420' },
  chif: { coat: '#cf5a2c', dark: '#3a2420', light: '#fff4e6', nose: '#1a1210' },
  tiana: { pajama: '#e6cfa4', pajamaShade: '#c9ae80', earInside: '#f7a8b8', wool: '#ffffff', face: '#f6dcd0' },
  carino: { fur: '#8cc4ee', shade: '#6aa8de', cloud: '#2740a8', nose: '#2f55c8' }, // el Cariñosito
  pipu: { body: '#8e939c', belly: '#ffffff', beak: '#ffb02e', eyes: '#26262e', closedEyes: '#5d626c' },

  // ---------- Física (píxeles y segundos) ----------
  physics: {
    maxSpeed: 100,
    accel: 720,
    airAccel: 520,
    friction: 900,
    airFriction: 260,
    gravity: 900,
    maxFall: 330,
    jump: 312, // velocidad inicial del salto
    jumpCut: 120, // al soltar el botón, el salto se recorta a esta velocidad
    springJump: 455, // rebote del honguito
    coyote: 0.1, // margen para saltar justo después de dejar el borde
    jumpBuffer: 0.12, // margen para pulsar salto justo antes de aterrizar
  },

  // Menú con nieve y gorritos. Cuando pase diciembre: false.
  menuNavidad: true,

  // ---------- Nivel 3 ----------
  tiempo: {
    // En la niebla pesa caminar: velocidad y salto según los pedacitos que lleva
    // (posición 0 = ninguno, 1 = uno). Con dos o más, la física normal.
    heavy: [
      { speed: 0.8, jump: 0.92 },
      { speed: 0.9, jump: 0.96 },
    ],
  },

  // ---------- Audio ----------
  audio: {
    startMuted: false,
    sfxVolume: 0.5,
    musicVolume: 0.22,
    music: true,
  },
};
