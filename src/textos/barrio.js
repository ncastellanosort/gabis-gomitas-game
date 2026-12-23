// Textos del nivel 5 · La Nochebuena de Gabis (en primera persona).
// Las cartas y las fotos se comparten con src/textos/nochebuena.js: se cambian allá.
import N from './nochebuena.js';

export default {
  // La contraseña para entrar. Si cambias la palabra, cambia los versos: sus iniciales,
  // con el alfabeto al revés (A↔Z, B↔Y...), deben dar la palabra (npm test lo revisa).
  clave: {
    // Antes de esta fecha no se puede entrar (-05:00 = hora de Colombia).
    desde: '2026-12-24T17:00:00-05:00',
    cerrada: {
      menu: 'se abre el 24 a las 5 pm',
      versos: ['Por orden del rey, esta tablilla permanece sellada.', 'Se abrirá el 24 de diciembre, a las 5 de la tarde.', 'Ni un minuto antes, mi reina.'],
      falta: 'Faltan',
    },
    palabra: 'OJOS',
    titulo: 'El decreto del rey',
    versos: [ // L Q L H → O J O S
      'La más linda de mi reino lleva crespos por corona.',
      'Quien la encuentre brava, que le lleve gomitas.',
      'Los reyes darían su oro por besar sus cacheticos.',
      'Hasta la luna se apena cuando ella me mira.',
    ],
    pista: 'La reina mira primero donde todo comienza, y luego pone el alfabeto de cabeza.',
    vacio: 'Una palabra rompe el sello.',
    mal: [ // una por cada intento fallido; la última se repite
      'El sello no cede...',
      'Mira la primera letra de cada verso.',
      'Cuatro versos, cuatro letras. Ahora, el alfabeto de cabeza.',
      'De cabeza: la A es Z, la B es Y, la C es X... (sin la Ñ)',
    ],
    bien: 'Tus OJOS. Siempre fueron la llave.',
    borrar: 'Borrar',
    volver: 'VOLVER',
  },

  intro: [
    'Nivel 5 · La Nochebuena de Gabis',
    'Es 24... y se fue la luz en todo el barrio',
    'Busca las 5 cosas que faltan. Arya te guía',
  ],
  label: 'Navidad',
  heartsLabel: 'Velitas',
  moods: N.moods,
  pieces: {
    ...N.pieces,
    bunuelos: { name: 'los buñuelos', say: 'Buñuelos calienticos... a uno le va a faltar un mordisco.' },
    nino: { name: 'el Niño Dios', say: '¡El Niño Dios! Hay que llevarlo al pesebre.' },
    estrella: { name: 'la estrella', say: '¡La estrella! Ahora sí: directo al árbol.' },
  },
  allPieces: '¡Está todo! Lleva la estrella al árbol de la plaza',
  names: N.names,
  recuerdos: N.recuerdos,
  recuerdosTodos: 'Encontraste las 4 fotos',
  letter: N.letter,
  siguiente: N.siguiente,

  // Lo que se puede hacer (botón o tecla E)
  accion: { caja: 'ABRIR LA CAJA', bunuelos: 'COGER LOS BUÑUELOS', pipu: 'HABLAR CON PIPU', bufanda: 'COGER LA BUFANDA', chif: 'DESENREDAR', tiana: 'HABLAR CON TIANA', carino: 'HABLAR', nino: 'PONER AL NIÑO', estrella: 'COGER LA ESTRELLA', puerta: 'ABRIR', foto: 'VER LA FOTO', arya: 'CONSENTIR A ARYA', muneco: 'SALUDAR' },

  inicio: 'Se fue la luz. ¿Justo HOY? Menos mal tengo mi farolito.',
  // Las cajas de su casa: 1 tiene las bolas
  cajas: { 2: 'Cables, cables... y falta la extensión más larga. Qué raro.', 3: 'Medias sin pareja. Ni en Navidad aparecen.' },
  espejo: 'Hola, guapa.',
  olor: 'Mmm... huele a buñuelo. Voy a seguir ese olorcito.',
  carino: ['¡Los cuidé toda la noche! Bueno... me comí uno.', 'Llévalos, están calienticos. ¡Un abrazo!'],
  pipu: {
    pide: 'Tengo natilla... pero perdí mi bufanda patinando. ¿Me la buscas?',
    espera: 'Creo que se me voló hacia los pinos del fondo.',
    gracias: '¡MI BUFANDA! Toma la natilla. Trato es trato.',
    luego: 'Soy un pingüino. Nací para esto.',
  },
  bufanda: '¡La bufanda de Pipu! Estaba detrás de los pinos.',
  hielo: 'Uy, esto resbala. Despacito, despacito...',
  chif: { antes: 'Yo solo quería ayudar con las luces... ¿me desenredas?', mitad: ['¡Ay! Por ahí no, que me haces cosquillas.', 'Ya casi... jala esa.'], despues: '¡Libre! Mira, tenía al Niño Dios bien guardadito.', luego: 'No vuelvo a tocar una extensión.' },
  tiana: { antes: 'Me pidieron hacer de oveja. SOY una oveja. Qué ofensa.', falta: 'El Niño lo tiene Chif... si es que lo desenredas.', despues: 'Beee... bueno. Quedó lindo el pesebre. Pero no me miren.' },
  ponerNino: 'Listo, chiquito. En tu camita.',
  muneco: 'Un muñeco de nieve. Tiene más frío que yo.',
  puerta: 'Está cerrada... y adentro algo hace «bzzzz».',
  abre: '¿Oíste eso? Sonó una puerta... por donde va ese cable.',
  garaje: 'Mil extensiones conectadas... Esto huele a mi bobio.',
  arya: ['¡Guau!', '¡Guau, guau!', '¡Guau! (¡por acá!)'],
  aryaMimo: '(colita feliz)',

  falta: N.falta,
  y: N.y,
  final: { ...N.final, pone: 'A ver... la estrella va arriba del todo.', llama: 'Amor... date la vuelta.' },
  // Al cerrar la última carta: él lo dice, la pantalla se oscurece y espera (es el momento
  // de darle el regalo en persona). Sigue cuando ella toca el botón.
  regalo: {
    dice: ['Pero amor, ¡falta tu regalo en la vida real!', 'Ahorita solo somos figuritas...', 'Cierra los ojos.'],
    boton: 'ABRIR LOS OJOS',
  },
  bigText: 'FELIZ NAVIDAD',
  finalMessage: N.finalMessage,
  finalNote: N.finalNote,
  stay: N.stay,
  jumpLabel: 'CAMINAR',
  controlsOnly: true,
  controls: [['W S', 'caminar'], ['← →', 'girar'], ['E', 'coger o hablar'], ['Arrastrar', 'mirar'], ['P', 'pausa']],
  controlsTouch: [['◀ ▶', 'girar'], ['CAMINAR', 'avanzar'], ['Arrastra', 'mirar']],
  music: 'nochebuena',
  musicEnd: 'nochebuena',
};
