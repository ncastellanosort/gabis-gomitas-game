// Textos del nivel 4 · El trineo de Arya.
export default {
  intro: [
    'Nivel 4 · El trineo de Arya',
    'Ya casi es Nochebuena... y faltan los regalos',
    'Mantén SALTAR para subir y suéltalo para bajar',
  ],
  label: 'Regalos',
  heartsLabel: 'Estrellitas',
  // Texto bajo el contador: 3 = tejados, 4 = tormenta, 5 = aurora (las primeras no se usan)
  moods: ['', '', '', 'Sobre los tejados', 'En plena tormenta', 'Tocando las estrellas'],
  // Las casas, en orden de entrega
  pieces: {
    chif: { name: 'Chif' },
    tiana: { name: 'Tiana' },
    carino: { name: 'Cariñosito' },
    pipu: { name: 'Pipu' },
    arya: { name: 'Arya' },
  },
  allPieces: '¡Todos entregados! Pero... todavía queda uno',
  names: { her: 'Gabis', him: 'Nicolás' },

  action: 'SOLTAR REGALO',
  // Aviso al empezar cada tramo
  zones: [null, 'TORMENTA DE NIEVE\n¡Agárrate, Arya!', 'LA AURORA\nPasa por los aros para volar más rápido'],
  // Al ver la casa a lo lejos
  spot: {
    chif: '¡La casa de Chif! Apunta a la chimenea.',
    tiana: 'Ahí vive Tiana. Con cuidadito.',
    carino: '¡Casi no veo! ¿Ese es el Cariñosito?',
    pipu: 'Un iglú... Pipu por fin está en su clima.',
    arya: '¿Arya, esa no es TU casita?',
  },
  // Lo que dice cada quien al recibir su regalo
  thanks: {
    chif: '¿Para mí? ¡Yo que estaba acostado sin hacer nada!',
    tiana: 'Beee... y esta vez no me tiraste a mí. Gracias.',
    carino: '¡Es un abrazo! Bueno, viene en caja, pero es un abrazo.',
    pipu: '¿Son gomitas? Digo... ¡qué sorpresa!',
    arya: '¡GUAU! (me lo pedí yo misma)',
  },
  // Lo que dicen si el regalo no cae: corren al siguiente tejado a esperarlo
  miss: {
    chif: '¡Se pasaron! Corro al otro tejado.',
    tiana: 'Beee... ¡por acá, vuelvan!',
    carino: '¡No pasa nada! Los espero más adelante.',
    pipu: '¡Oigan! ¡Mi regalo!',
    arya: '¿Guau? (¿y el mío?)',
  },
  aryaHelp: '¡Guau! (yo me encargo)', // tras varios intentos, Arya lo entrega sola
  cloud: ['¡Ay, me tragué una nube!', '¡Brrr! ¡Qué frío!', 'Esa nube no estaba ahí.'],
  kite: '¿Una cometa a estas horas?',
  last: 'Queda un regalo... y no tiene nombre.',

  // ---------- Escena final ----------
  // BORRADOR: diálogos y carta provisionales. Cámbialos por los tuyos.
  endHer1: 'Me sobró uno. No dice de quién es.',
  endHim1: 'Míralo bien. Es el que venía para ti.',
  endHer2: '¿Lo llevé conmigo todo el camino?',
  bigText: 'FELIZ NAVIDAD',
  endHim2: 'Repartiste para todos. Este te tocaba a ti.',
  // BORRADOR: la carta que sale del regalo.
  letter: {
    foto: 'trineo',
    to: 'Para Gabis:',
    body: [
      'Hoy cruzaste tejados, una tormenta y hasta una aurora para que nadie se quedara sin regalo.',
      'Por eso el último no tenía nombre: quería que lo encontraras tú, cuando ya no quedara nadie más por quien correr.',
      'Que esta Navidad también te cuide a ti.',
    ],
    closing: '¡Feliz Navidad, mis cacheticos!',
    sign: 'Att. Nicolás',
    button: 'GUARDAR LA CARTA',
  },
  finalMessage: 'No quedó nadie sin regalo. Tú tampoco.',
  finalNote: 'Arya pide que le paguen el turno en galletas.',
  stay: 'DAR UNA VUELTA JUNTOS',
  freeHim: '¿A dónde vamos?',
  freeHer: 'A donde quiera Arya.',

  controlsOnly: true, // esta lista reemplaza a la común
  controls: [['Espacio', 'mantener para subir'], ['← →', 'frenar o acelerar'], ['E o clic', 'soltar regalo'], ['P', 'pausa'], ['M', 'sonido']],
  controlsTouch: [['SALTAR', 'mantener para subir'], ['◀ ▶', 'frenar o acelerar'], ['Toca el cielo', 'soltar regalo']],
  music: 'trineo',
  musicEnd: 'love',
};
