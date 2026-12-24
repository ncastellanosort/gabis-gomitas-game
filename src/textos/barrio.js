// Textos del nivel 5 · La Nochebuena de Gabis (en primera persona).
// Las cartas y las fotos se comparten con src/textos/nochebuena.js: se cambian allá.
import N from './nochebuena.js';

export default {
  // La tablilla de la entrada. Si cambias la palabra, cambia los versos: sus iniciales,
  // con el alfabeto al revés (A↔Z, B↔Y...), deben dar la palabra (npm test lo revisa).
  clave: {
    // Lo primero que se pide: la contraseña secreta que escribe Nicolás cuando ya esté con ella.
    // Da igual con mayúsculas, tildes o espacios. Después aparece el acertijo.
    cerrada: {
      secreta: 'FELIZNAVIDADGABIS',
      menu: 'se abre con una contraseña secreta',
      versos: ['Por orden del rey, esta tablilla permanece sellada.', 'Solo él conoce la contraseña secreta.', 'La escribirá cuando esté a tu lado, mi reina.'],
      pide: 'Contraseña secreta',
      entrar: 'ENTRAR',
      mal: 'Esa no es. El sello sigue cerrado...',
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
  // Al cerrar la última carta: el regalo de verdad (una cajita con una cadena y un corazón de oro).
  // Los dos botones los toca Nicolás; el juego espera lo que haga falta.
  regalo: {
    dice: ['Pero amor, ¡falta tu regalo en la vida real!', 'Ahorita solo somos figuritas...', 'Cierra los ojos y estira las manos.'],
    boton: 'YA TIENE LA CAJITA', // a oscuras: se la entregas, tocas y le dices que abra los ojos
    cajita: ['Mira... yo también tengo una cajita.', 'La mía es de pixeles. La tuya es de verdad.', 'Abre la tuya primero.'],
    boton2: 'YA LA ABRIÓ', // cuando ya vio la cadena: ahí se abre la del juego
    corazon: ['Este es mi corazón.', 'Aquí adentro solo eran pixeles...', '...así que lo saqué del juego para dártelo.'],
    musica: 'nochebuena',
  },
  bigText: 'FELIZ NAVIDAD',
  finalMessage: N.finalMessage,
  finalNote: 'Ahora mi corazón lo llevas tú.',
  stay: N.stay,
  jumpLabel: 'CAMINAR',
  controlsOnly: true,
  controls: [['W S', 'caminar'], ['← →', 'girar'], ['E', 'coger o hablar'], ['Arrastrar', 'mirar'], ['P', 'pausa']],
  controlsTouch: [['◀ ▶', 'girar'], ['CAMINAR', 'avanzar'], ['Arrastra', 'mirar']],
  music: 'nochebuena',
  musicEnd: 'nochebuena',
};
