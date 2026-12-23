// Textos del nivel 5 · La Nochebuena de Gabis. Todo lo de aquí se puede cambiar.
export default {
  intro: [
    'Nivel 5 · La Nochebuena de Gabis',
    'Es 24... y se fue la luz en todo el barrio',
    'Recoge las 5 cosas que faltan y préndelo todo',
  ],
  label: 'Navidad', // contador del HUD
  heartsLabel: 'Velitas',
  // De 0 objetos al máximo
  moods: [
    'Sin luz y de mal genio',
    'Prendiendo motores',
    'Con antojo de buñuelo',
    'Espíritu navideño: cargando',
    'Casi, casi Nochebuena',
    'Que se prenda esto',
  ],
  // kind → nombre y lo que dice al recogerlo
  pieces: {
    bolas: { name: 'las bolas del árbol', say: '¡Las bolas del árbol! Y sin una sola quebrada. Milagro.' },
    bunuelos: { name: 'los buñuelos', say: 'Buñuelos calienticos... a uno le va a faltar un mordisco.' },
    natilla: { name: 'la natilla', say: 'Natilla. Tiembla más que yo en este hielo.' },
    nino: { name: 'el Niño Dios', say: '¡El Niño Dios! ¿Quién lo dejó acá arriba?' },
    estrella: { name: 'la estrella', say: '¡La estrella! Ahora sí: directo al árbol.' },
  },
  allPieces: '¡Está todo! Lleva la estrella al árbol de la plaza',
  names: { her: 'Gabis', him: 'Mi bobio' },

  // ---------- Las cartas de Nicolás ----------
  // Una por ventana secreta, en orden: su calle, los tejados, el parque, la plaza.
  // `foto` es el dibujo que la acompaña (src/navidad/fotos.js).
  recuerdos: [
    {
      foto: 'bolsas',
      to: 'Nuestra primera Navidad',
      body: [
        '¿Te acuerdas de la primera Navidad que pasamos juntos? Me regalaste 2 bolsas, una de Navidad y una de cumpleaños. ¡Sentí que era el hombre más afortunado del planeta Tierra! Venían los carros, gomitas, el primer buso que me diste y más cosas.',
        'Habíamos intentado que vinieras, pero por distintas razones no se pudo :( (tu mamá).',
        'Pero desde ese momento sabía que tenía un ángel caído del cielo dándome el camino para seguir con todo.',
      ],
      button: 'GUARDAR EL RECUERDO',
    },
    {
      foto: 'vestido',
      to: 'Nuestro anterior 24',
      body: [
        'Ahora vamos con el segundo: el de nuestro anterior 24, que al fin sí pudiste venir.',
        'Fuimos en días anteriores al H&M a comprar tu vestido. Aún tengo la imagen en mi cabeza de ti saliendo del probador con ese vestido puesto. ¡No me la puedo quitar nunca de la mente!',
      ],
      button: 'GUARDAR EL RECUERDO',
    },
    {
      foto: 'reloj',
      to: 'El reloj sencillo',
      body: [
        'Anteriormente te había dicho que me gustaría un reloj sencillo (sí, ya sé que dices que soy un aburrido), y yo pensaba en qué iba a ser mi regalo...',
        'Hasta que DISIMULADAMENTE DIJISTE: «ESTÁ EN DESCUENTO EN FALABELLA». Y yo ahí dije que ese mismo iba a ser mi regalo.',
      ],
      button: 'GUARDAR EL RECUERDO',
    },
    {
      foto: 'regalos',
      to: 'La entrega de regalos',
      body: [
        'Ese día viví uno de los momentos más lindos que tengo contigo y mi familia entera, todos entregándonos los regalos.',
        'Verte tímida, con miedo a la hora de recibir o entregar, dejó mi corazón muchísimo más enamorado.',
      ],
      button: 'GUARDAR EL RECUERDO',
    },
  ],
  // Colores de la ropa en las fotos: ponlos como eran de verdad.
  fotos: { vestido: '#6f4022', buso: '#4a5a78' },
  verRecuerdo: 'VER EL RECUERDO', // botón junto a una ventana ya vista
  siguiente: 'SEGUIR', // en el final, si quedaron cartas sin encontrar
  recuerdosTodos: 'Encontraste las 4 ventanas secretas',

  // Lo que piensa en voz alta, en orden por el camino
  momentos: [
    '¿Se fue la luz? ¿Justo HOY?',
    'Paso yo y se prenden los faroles. Obvio.',
    '¿Y este cable tan largo? ¿De quién será?',
    'Esas guirnaldas sin luz no aguantan. Tiene que haber un enchufe.',
    'Uy, esto resbala. Despacito, despacito...',
    'Otra vez ese cable... y va derechito al árbol.',
  ],
  enchufe: ['¡Prendió! Ahora sí aguanta.', 'Otra más. Soy la electricista del barrio.', 'Esta parpadea... mejor paso rápido.'],

  // El elenco
  pipu: ['¡Por fin mi clima! Mira cómo patino.', 'Soy un pingüino. Nací para esto.'],
  chif: { antes: 'Yo solo quería ayudar con las luces... ¿me desenredas?', despues: '¡Libre! Y mira: quedó un puentecito de luces.', luego: 'No vuelvo a tocar una extensión.' },
  tiana: { antes: 'Me pidieron hacer de oveja. SOY una oveja. Qué ofensa.', despues: 'Beee... bueno. Quedó lindo el pesebre. Pero no me miren.' },
  carino: 'Estaba hablando con el árbol... ¡y de repente se apagó! :(',
  desenredar: 'DESENREDAR',
  ponerNino: 'Listo, chiquito. En tu camita.',

  falta: 'Al árbol todavía le falta: {cosas}.',
  y: ' y ',

  // Escena final
  final: {
    pone: 'A ver... la estrella va arriba del todo.',
    confiesa1: 'Amor... el apagón fui yo.',
    confiesa2: 'Conecté demasiadas luces preparándote la sorpresa.',
    ella: '¡NICOLAS! ...Te quedó hermoso.',
    el: 'Tú lo prendiste todo. Feliz Navidad, mi crespita.',
  },
  bigText: 'FELIZ NAVIDAD',
  // La carta de este 24.
  letter: {
    foto: 'este24',
    to: 'Y este 24',
    body: [
      'Y míranos ahora, jeje. Ya estamos acá juntos de nuevo otro año, con nuestras familias, en una noche especial donde compartiremos entre todos, y especialmente contigo, amor de mi vida.',
      'Gracias por darme la posibilidad de seguir a tu lado. ¡Espero seguir aumentando los niveles en próximos 24s!',
    ],
    closing: '¡Te amo!',
    sign: 'Att. Mico',
    button: 'GUARDAR LA CARTA',
  },
  finalMessage: 'Feliz Navidad, mi crespita hermosa',
  finalNote: 'El barrio quedó prendido. Puedes pasear lo que quieras.',
  stay: 'PASEAR POR EL BARRIO',
  controls: [['E', 'ayudar']],
  controlsTouch: [],
  music: 'nochebuena',
  musicEnd: 'nochebuena', // la misma, ya con todos los instrumentos
};
