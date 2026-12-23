// Nivel 4 · El trineo de Arya: un vuelo sin fin sobre los tejados.
// No hay mapa de casillas: las casas, nubes y estrellitas se van poniendo por
// delante a medida que se vuela (ver src/navidad/trineo-logica.js).

import { createBase } from '../level.js';

export const HOUSES = ['chif', 'tiana', 'carino', 'pipu', 'arya']; // orden de entrega
export const STARS_PER_LEG = 10;

export function createTrineoLevel() {
  const L = createBase('trineo', 'xmas', 80, 13).level;
  L.width = 1e7; // se vuela hasta terminar: nunca se acaba el cielo
  L.waterY = 1e9; // aquí no hay agua donde caer
  L.start = { x: 200, y: 104 };
  // Las entregas cuentan como las gomitas de los otros niveles; no se recogen
  // tocándolas, así que esperan fuera del mapa.
  L.gomitas = HOUSES.map((kind, i) => ({ kind, x: -9999, y: -9999, color: i }));
  L.hearts = Array.from({ length: (HOUSES.length + 1) * STARS_PER_LEG }, () => ({ x: -9999, y: -9999 }));
  return L;
}
