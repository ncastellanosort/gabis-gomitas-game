// Nivel 2 · El asesinato de Pipu: el jardín de noche, el sendero con lluvia,
// la casa a oscuras (apagón) y el patio trasero con la camita de Arya.
// Diseño completo y contrato de datos: .kiro/caso-pipu/DISENO.md (§2 y §4.1).

import { TILE, T, GROUND, createBase } from '../level.js';

export const PIPU_COLS = 264;

// Zonas (columnas). Las pruebas y el diseño se apoyan en estos rangos.
export const PIPU_ZONES = {
  escena: [0, 32], // Z1
  colina: [36, 66], // Z2
  corral: [67, 86], // Z3
  estanque: [87, 123], // Z4
  sendero: [124, 185], // Z5 (lluvia, bifurcación)
  basurero: [186, 199], // Z6 (puerta en la columna 200)
  cocina: [201, 211], // Z7
  lavanderia: [212, 223], // Z8
  cuarto: [224, 235], // Z9
  garaje: [236, 246], // Z10
  patio: [247, PIPU_COLS - 1], // Z11
};

export function createPipuLevel() {
  const B = createBase('pipu', 'night', PIPU_COLS);
  const L = B.level;
  const { px, ground, plat, block } = B;
  const G = GROUND * TILE;
  const Z = PIPU_ZONES;
  const top = (r) => r * TILE; // y de la superficie de la fila r
  const clue = (kind, c, r = GROUND, extra = {}) => ({ kind, x: px(c), y: top(r) - 12, ground: top(r), ...extra });

  // =====================================================================
  // ACTO I · La escena
  // =====================================================================
  // ---- Z1: la escena del crimen ----
  ground(0, 32);

  // ---- Z2: la colina de Chif (el suelo sigue hasta el estanque) ----
  ground(36, 104);
  plat(40, 42, 10);
  plat(44, 46, 8);
  ground(49, 58, 10);
  plat(60, 62, 9); // repisa con el primer pedazo de foto

  // ---- Z3: el corral de Tiana ----
  plat(72, 78, 6); // se sube con el honguito

  // ---- Z4: el estanque ----
  // Las babas quedan en suelo plano y despejado (Arya se sienta encima).
  plat(106, 108, 11, T.CLOUD);
  plat(111, 113, 9, T.CLOUD);
  plat(116, 118, 11, T.CLOUD);

  // =====================================================================
  // ACTO II · El rastro
  // =====================================================================
  // ---- Z5: el sendero de las huellas (con lluvia) ----
  ground(120, 131);
  // charquito (hueco con agua) en 132-134
  ground(135, 160); // abajo: el callejón sin salida
  // Bifurcación en la columna ~142: arriba sigue el camino bueno.
  plat(142, 144, 10);
  plat(145, 146, 8);
  plat(147, 160, 7); // camino de arriba (muy alto para subir desde abajo)
  block(161, 163, 7, 14); // pared del callejón; arriba se camina
  // Bajada (y subida de vuelta) del otro lado de la pared
  plat(165, 166, 8);
  plat(168, 170, 10);
  ground(164, 199);

  // ---- Z6: el basurero junto a la casa ----
  // La fachada: puerta de 3 casillas y pared hasta arriba para que no se salte.
  const DOOR_COL = 200;
  ground(DOOR_COL, L.cols - 1);
  block(DOOR_COL, DOOR_COL, 0, 8);
  for (let r = 9; r <= 11; r++) L.tiles[r * L.cols + DOOR_COL] = T.DOOR;
  L.door = { col: DOOR_COL, r0: 9, r1: 11, x: px(DOOR_COL), y: G };

  // =====================================================================
  // ACTO III · La casa (por dentro, sin luz)
  // =====================================================================
  // Muebles que se pueden pisar (madera); el renderer los dibuja encima.
  plat(202, 204, 10); // mesón de la cocina
  plat(214, 215, 10); // lavadora
  plat(225, 228, 11); // camota de Chif y Cariñosito
  plat(230, 232, 9); // estante con el último pedazo de foto
  plat(237, 239, 10); // repisa de herramientas del garaje

  // =====================================================================
  // ACTO IV · El veredicto: patio trasero (el suelo ya llega hasta el final)
  // =====================================================================

  L.start = { x: px(7), y: G };
  L.scene = { x: px(15), y: G }; // silueta de tiza
  L.bed = { x: px(257), y: G };

  // Evidencias (x, y = centro del sprite; ground = suelo donde descansa).
  // OJO: babas va antes que pluma (el juego busca la primera pista escondida).
  L.clues = [
    clue('pelos', 22),
    clue('huellas', 45, 8),
    clue('foto', 61, 9, { piece: 0 }),
    clue('foto', 75, 6, { piece: 1 }),
    clue('babas', 94, GROUND, { hidden: true }), // Arya se sienta encima
    clue('envoltorio', 112, 9),
    clue('foto', 158, GROUND, { piece: 2 }), // premio del callejón sin salida
    clue('recibo', 190),
    clue('reloj', 205),
    clue('pluma', 207, GROUND, { inside: 'safe' }), // aparece al abrir la caja
    clue('relleno', 222),
    clue('foto', 231, 9, { piece: 3 }),
    clue('migas', 250, GROUND, { uv: true }),
  ];

  L.suspects = {
    chif: { x: px(54), y: top(10) },
    tiana: { x: px(82), y: G },
    carino: { x: px(20), y: G, facing: -1 }, // al otro lado de la escena del crimen
  };

  L.stations = [
    { id: 'door', type: 'door', x: px(198), y: G },
    { id: 'safe', type: 'safe', x: px(207), y: G },
    { id: 'print-caja', type: 'print', surface: 'caja', x: px(210), y: G },
    { id: 'print-ventana', type: 'print', surface: 'ventana', x: px(219), y: G },
    { id: 'lab', type: 'lab', x: px(242), y: G },
  ];

  // Casa: fondo de pared desde la fachada; cuartos sin paredes internas.
  const edge = (c) => c * TILE; // borde izquierdo de la columna
  L.interiors = [{ x0: edge(DOOR_COL), x1: edge(Z.patio[0]) }];
  L.rooms = ['cocina', 'lavanderia', 'cuarto', 'garaje'].map((name) => ({ name, x0: edge(Z[name][0]), x1: edge(Z[name][1] + 1) }));
  L.rain = { x0: edge(Z.sendero[0]), x1: edge(Z.sendero[1] + 1) };
  L.acts = [
    { x: 0, act: 1 },
    { x: edge(Z.sendero[0]), act: 2 },
    { x: edge(Z.cocina[0]), act: 3 },
    { x: edge(Z.patio[0]), act: 4 },
  ];

  // Muebles (solo visual). x = centro; y = base donde se apoya (suelo o
  // superficie de la madera); en los de pared (clock, window, toolrack) y es
  // la altura del centro sobre la pared.
  const mid = (c0, c1) => ((c0 + c1 + 1) * TILE) / 2;
  L.furniture = [
    { type: 'trash', x: px(189), y: G },
    { type: 'fridge', x: px(201), y: G },
    { type: 'counter', x: mid(202, 204), y: top(10) },
    { type: 'clock', x: px(205), y: top(7) }, // donde colgaba; el reloj está en el suelo
    { type: 'washer', x: mid(214, 215), y: top(10) },
    { type: 'window', x: px(219), y: top(9) },
    { type: 'bedbig', x: mid(225, 228), y: top(11) },
    { type: 'shelf', x: mid(230, 232), y: top(9) },
    { type: 'toolrack', x: mid(237, 239), y: top(10) },
    { type: 'labtable', x: px(242), y: G },
  ];

  // Pistas que solo se ven con la linterna UV: patitas por el camino bueno.
  const marks = [];
  const trail = (c0, c1, r, type = 'paw') => {
    for (let x = px(c0); x <= px(c1) + 0.1; x += 24) marks.push({ x, y: top(r), type });
  };
  trail(124, 130, GROUND);
  marks.push({ x: px(131), y: G, type: 'drip' }, { x: px(135), y: G, type: 'drip' }); // a cada lado del charco
  trail(136.5, 141, GROUND);
  marks.push({ x: px(141.6), y: G, type: 'arrow', dir: 'up' });
  trail(143, 144, 10);
  trail(145.5, 145.5, 8);
  marks.push({ x: px(147), y: top(7), type: 'arrow', dir: 'right' });
  trail(148.5, 163, 7);
  trail(165.5, 165.5, 8);
  trail(169, 169, 10);
  trail(171, 185, GROUND);
  L.uvMarks = marks;

  // La sombra (Nico) huye cada vez que la detective se acerca; en el último
  // punto (final del sendero, antes del basurero) por fin da la cara.
  L.shadowSpots = [
    { x: px(29), y: G },
    { x: px(64), y: G },
    { x: px(122), y: G },
    { x: px(138), y: G },
    { x: px(182), y: G },
  ];
  // Notas anónimas (texto y acertijo en config.js / caso.js)
  L.papers = [
    { x: px(66), y: G, note: 0 }, // César
    { x: px(103), y: G, note: 1 }, // espejo, a la orilla del estanque
    { x: px(194), y: G, note: 2 }, // acróstico con tinta invisible
  ];

  B.hearts([
    [11, 11], [27, 11], [34, 9.5],
    [41, 8.5], [51, 8.5], [56, 8.5], [61, 7],
    [70.5, 6.5], [73, 4.5], [77, 4.5],
    [107, 9.5], [112, 7], [117, 9.5],
    [128, 11], [133, 10], [143, 8.5], [146, 6.5], [150, 5.5], [154, 5.5], [155, 11], [162, 5.5], [169, 8.5], [176, 11],
    [187, 11], [196, 11],
    [203, 8.5], [214.5, 8.5], [226.5, 9.5], [231, 7], [238, 8.5],
    [249, 11], [253, 11],
  ]);
  B.springs([[70, GROUND]]);

  // Decoración de fuera (dentro de la casa no hay árboles ni faroles).
  [[3, 1], [30, 0], [67, 1], [99, 0], [121, 1], [176, 0], [185, 1], [262, 0]].forEach(([c, v]) => B.put('tree', c, { variant: v }));
  [10, 38, 64, 88, 126, 173, 186, 248, 261].forEach((c, i) => B.put('bush', c, { variant: i % 2 }));
  [19, 47, 68, 96, 130, 175, 197, 254].forEach((c) => B.put('lamp', c));
  B.put('sign', 25);
  B.put('sign', 140); // en la bifurcación

  // Columnas ocupadas: sin flores encima de pistas, personajes ni estaciones.
  const busy = [13, 14, 15, 16, 17, 255, 256, 257, 258, 259, 260];
  const col = (x) => Math.floor(x / TILE);
  const mark = (x, w = 1) => { for (let d = -w; d <= w; d++) busy.push(col(x) + d); };
  L.clues.forEach((c) => mark(c.x));
  Object.values(L.suspects).forEach((s) => mark(s.x));
  L.stations.forEach((s) => mark(s.x));
  L.papers.forEach((p) => mark(p.x));
  L.shadowSpots.forEach((s) => mark(s.x, 0));
  L.furniture.forEach((f) => mark(f.x, 0));
  return B.finish(busy);
}
