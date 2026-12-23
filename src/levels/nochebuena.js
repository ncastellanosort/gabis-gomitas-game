// Nivel 5 · La Nochebuena de Gabis: se fue la luz del barrio y ella lo enciende.
// Cinco zonas: su calle, los tejados, el parque helado, el pesebre y la plaza.

import { TILE, GROUND, createBase } from '../level.js';

export function createNochebuenaLevel() {
  const B = createBase('nochebuena', 'xmas', 192);
  const L = B.level;
  const { px, ground, plat } = B;
  const G = GROUND * TILE;

  // Dónde empieza cada zona (columna). Cada objeto enciende la suya.
  L.zonas = [0, 40, 86, 119, 148];

  // ---- Zona 1: su calle ----
  ground(0, 39);
  plat(8, 11, 9);
  plat(12, 15, 6); // buhardilla con la primera ventana
  plat(21, 23, 10);
  plat(25, 28, 8);
  ground(37, 39, 11);

  // ---- Zona 2: los tejados ----
  // Entre casa y casa solo hay guirnaldas: sin luz no sostienen.
  ground(40, 46, 9);
  B.thought(47, 52, 9, 0);
  ground(53, 59, 8);
  plat(55, 57, 5);
  B.thought(60, 65, 8, 1);
  ground(66, 71, 7);
  plat(66, 68, 4); // buhardilla con la segunda ventana
  B.thought(72, 77, 8, 2); // esta hace mal contacto
  ground(78, 83, 9);
  ground(84, 85, 11);

  // ---- Zona 3: el parque helado ----
  ground(86, 106);
  plat(97, 101, 9);
  ground(109, 118); // el hueco del hielo queda en 107 y 108
  plat(115, 118, 5); // casita del árbol con la tercera ventana (se sube con el honguito)

  // ---- Zona 4: el pesebre ----
  ground(119, 147);
  B.thought(126, 129, 9, 3); // las luces de Chif: prenden cuando ella lo desenreda
  plat(131, 134, 6);

  // ---- Zona 5: la plaza ----
  ground(148, L.cols - 1);
  plat(151, 154, 9);
  plat(156, 159, 7);
  plat(151, 153, 4);
  plat(181, 183, 10);
  plat(185, 188, 7); // buhardilla con la cuarta ventana

  L.start = { x: px(3), y: G };
  L.arbol = { x: px(170), y: G, alto: 130 };
  L.goalX = px(164);
  L.hielo = [px(89) - 8, px(110) + 8]; // tramo donde resbala (px)
  L.pista = [px(91), px(105)]; // por donde patina Pipu
  L.establo = { x: px(140), y: G };

  // Enchufes que prenden cada guirnalda (al tocarlos). La 3 se prende sola con la de Chif.
  L.enchufes = [
    { x: px(45), y: 9 * TILE, i: 0 },
    { x: px(56), y: 5 * TILE, i: 1 },
    { x: px(70), y: 7 * TILE, i: 2 },
  ];

  // Lo que falta para la Navidad (kind → textos en src/textos/nochebuena.js)
  L.gomitas = [
    { kind: 'bolas', x: px(27), y: 8 * TILE - 12, color: 0 },
    { kind: 'bunuelos', x: px(68), y: 7 * TILE - 12, color: 1 },
    { kind: 'natilla', x: px(99), y: 9 * TILE - 12, color: 2 },
    { kind: 'nino', x: px(133), y: 6 * TILE - 12, color: 2 },
    { kind: 'estrella', x: px(152), y: 4 * TILE - 12, color: 2 },
  ];

  // Velitas apagadas (usan las casillas de los corazoncitos): quedan prendidas al pasar.
  B.hearts([
    [6, 11], [9, 8], [18, 11], [22, 9], [31, 11], [35, 11],
    [42, 8], [54, 7], [58, 7], [79, 8], [82, 8],
    [88, 11], [98, 8], [101, 8], [112, 11], [116, 4],
    [121, 11], [131, 5], [136, 11], [145, 11],
    [151, 8], [157, 6], [159, 6], [162, 11], [178, 11], [182, 9],
  ]);
  B.springs([[113, GROUND]]);

  // Faroles: prenden cuando ella pasa.
  L.faroles = [5, 13, 20, 33, 87, 111, 120, 137, 149, 161, 179].map((c) => ({ x: px(c), y: G }));

  // Ventanas secretas con un recuerdo adentro (y = piso donde se para).
  L.ventanas = [
    { x: px(14), y: 6 * TILE },
    { x: px(67), y: 4 * TILE },
    { x: px(117), y: 5 * TILE },
    { x: px(187), y: 7 * TILE },
  ];

  L.suspects = {
    pipu: { x: px(98), y: G, facing: 1 },
    chif: { x: px(123), y: G, facing: -1 },
    tiana: { x: px(142), y: G, facing: -1 },
    carino: { x: px(175), y: G, facing: -1 },
  };

  // Lo que piensa en voz alta al pasar (line → momentos en los textos)
  L.moments = [
    { x: px(6), line: 0 },
    { x: px(16), line: 1 },
    { x: px(35), line: 2 },
    { x: px(43), line: 3 },
    { x: px(90), line: 4 },
    { x: px(150), line: 5 },
  ];

  // Pinos, muñecos de nieve y demás (los pinta el dibujo del nivel).
  L.adornos = [
    ['pino', 91], ['pino', 95], ['pino', 103], ['pino', 110], ['muneco', 114],
    ['pino', 119], ['pino', 126], ['pino', 130], ['muneco', 147], ['pino', 189],
  ].map(([type, c]) => ({ type, x: px(c), y: G }));
  // El cable misterioso que cruza todo el barrio (tramos a ras del suelo, en px)
  L.cable = [[px(30), px(37) - 8], [px(119), px(148)], [px(148), px(168)]];

  return B.finish(Array.from({ length: L.cols }, (_, c) => c)); // sin flores: hay nieve
}
