// Nivel 3 · Un tiempo para mí: un camino con niebla que va amaneciendo.
// Ella camina sola (con Arya). Recoge pedacitos de sí misma y con cada uno
// el mundo recupera el color. Él solo aparece de lejos, saludando.

import { TILE, T, GROUND, createBase } from '../level.js';

export function createTiempoLevel() {
  const B = createBase('tiempo', 'fog', 178);
  const L = B.level;
  const { px, ground, plat } = B;
  const G = GROUND * TILE;

  // ---- Zona 1: la niebla ----
  ground(0, 31);
  ground(13, 16, 11);
  ground(21, 26, 10);

  // ---- Zona 2: los pensamientos ----
  // Una pared que solo se sube pisando las nubes grises. Si se queda
  // mucho rato en una, la nube se deshace (los pensamientos pasan).
  ground(34, 75);
  B.thought(40, 42, 10, 0);
  B.thought(44, 46, 8, 1);
  B.thought(48, 50, 6, 2);
  ground(52, 58, 5);
  // Del otro lado, una escalerita de madera para poder volver si le faltó algo.
  plat(62, 63, 10);
  plat(59, 60, 8);
  plat(61, 62, 6);

  // ---- Zona 3: el lago del reflejo ----
  // Un muelle a ras del suelo: aquí no hay que saltar, solo mirar el agua.
  plat(76, 95, GROUND);

  // ---- Zona 4: su jardín ----
  ground(96, 139);
  plat(103, 106, 10);
  plat(109, 112, 8);
  plat(120, 124, 5, T.CLOUD);
  ground(128, 136, 10);
  ground(131, 136, 8);
  ground(137, 138, 10); // escalón para poder volver al lienzo desde el mirador

  // ---- Zona 5: el mirador ----
  ground(142, L.cols - 1);
  ground(156, L.cols - 1, 11);

  L.start = { x: px(4), y: G };
  L.lake = [76, 95]; // columnas donde se ve su reflejo en el agua
  L.mirror = { x: px(85), y: G }; // donde su reflejo le habla
  L.bench = { x: px(165), y: 11 * TILE }; // la banca del mirador (con la carta)
  L.goalX = px(158);

  // Pedacitos de ella (x, y = centro en píxeles). kind → textos en config.js
  L.gomitas = [
    { kind: 'paleta', x: px(24), y: 10 * TILE - 12, color: 0 },
    { kind: 'jazz', x: px(55), y: 5 * TILE - 12, color: 4 },
    { kind: 'baile', x: px(92), y: G - 12, color: 1 },
    { kind: 'musica', x: px(110), y: 8 * TILE - 12, color: 3 },
    { kind: 'lienzo', x: px(134), y: 8 * TILE - 12, color: 2 },
  ];

  // Gotitas de color (las mismas casillas que los corazoncitos de los otros niveles)
  B.hearts([
    [10, 11], [12, 11], [14.5, 9.5], [19, 11], [24, 8], [29, 11],
    [41, 8.5], [45, 6.5], [49, 4.5], [54, 3.5], [57, 3.5], [64, 11], [68, 11],
    [79, 11], [82, 11], [88, 11], [91, 11],
    [104, 8.5], [107.5, 7], [121, 3.5], [123, 3.5], [129, 8.5], [132, 6.5],
    [140.5, 10], [150, 11], [153, 11],
  ]);
  B.springs([[117, GROUND]]);

  // Cosas que ella piensa en voz alta al pasar (texto en config.js)
  L.moments = [
    { x: px(8), line: 0 },
    { x: px(36), line: 1 },
    { x: px(79), line: 2 },
    { x: px(99), line: 3 },
    { x: px(114), line: 4 }, // ve el honguito
    { x: px(148), line: 5 },
  ];

  // Él, de lejos, sobre las colinas del fondo. x: dónde está ella cuando lo ve;
  // frac: en qué parte de la pantalla aparece; ending: también en la escena final.
  L.farHim = [
    { x: px(84), frac: 0.74, range: 260 },
    { x: px(165), frac: 0.84, range: 200, ending: true },
  ];

  [[3, 0], [19, 1], [36, 0], [67, 1], [72, 0], [100, 1], [118, 0], [138, 1], [146, 0], [174, 1]].forEach(([c, v]) => B.put('tree', c, { variant: v }));
  [11, 28, 60, 102, 114, 125, 144, 170].forEach((c, i) => B.put('bush', c, { variant: i % 2 }));
  // Los farolitos que él dejó prendidos para que ella no se pierda
  [7, 30, 74, 98, 126, 151].forEach((c) => B.put('lamp', c));

  return B.finish([162, 163, 164, 165, 166, 167, 168]);
}
