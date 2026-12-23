// Tramos del nivel 5 para las pruebas: qué se toca, con qué física y en qué orden.
import { CONFIG } from '../src/config.js';
import { HEIGHT } from '../src/player.js';
import { createNochebuenaLevel } from '../src/levels/nochebuena.js';
import { fisicaHielo, enHielo } from '../src/navidad/nochebuena-logica.js';
import { solveTargets, touches } from './solver.mjs';

export const lvl = createNochebuenaLevel();
export const NORMAL = CONFIG.physics;
export const HIELO = fisicaHielo(NORMAL);
// Con todas las guirnaldas prendidas (o las que se digan).
export const guirnaldas = (...on) => { lvl.gate = (i) => on.includes(i); };

const pisa = (o, dx = 6) => (p) => p.onGround && Math.abs(p.x - o.x) < dx && Math.abs(p.y - o.y) < 1;
const obj = Object.fromEntries(lvl.gomitas.map((g) => [g.kind, { name: g.kind, x: g.x, test: touches(g) }]));
const vela = (i) => ({ name: `velita ${i}`, x: lvl.hearts[i].x, test: (p) => Math.abs(p.x - lvl.hearts[i].x) < 8 && Math.abs(p.y - HEIGHT / 2 - lvl.hearts[i].y) < 13 });
const enchufe = (i) => ({ name: `enchufe ${i}`, x: lvl.enchufes[i].x, test: pisa(lvl.enchufes[i]) });
const ventana = (i) => ({ name: `ventana ${i}`, x: lvl.ventanas[i].x, test: pisa(lvl.ventanas[i]) });
const cruza = (name, x, dir, physics) => ({ name, x, physics, test: (p) => (dir > 0 ? p.x >= x : p.x < x) });
const suelo = (name, col, row) => ({ name, x: lvl.start.x + (col - 3) * 16, test: pisa({ x: col * 16 + 8, y: row * 16 }, 8) });
const [h0, h1] = lvl.hielo;
const hielo = (t) => ({ ...t, physics: HIELO });
const chif = { name: 'chif', x: lvl.suspects.chif.x, test: pisa(lvl.suspects.chif, 10) };

// La partida completa, en tramos cortos.
export const IDA = [
  vela(0), ventana(0), vela(3), obj.bolas, suelo('tejado A', 42, 9), enchufe(0), suelo('tejado B', 54, 8), enchufe(1),
  suelo('tejado C', 67, 7), obj.bunuelos, ventana(1), enchufe(2), suelo('tejado D', 79, 9), suelo('parque', 87, 12),
  cruza('entra al hielo', h0, 1), hielo(obj.natilla), hielo(cruza('sale del hielo', h1, 1)), ventana(2), chif, obj.nino,
  { name: 'pesebre', x: lvl.establo.x, test: pisa(lvl.establo, 8) }, suelo('plaza', 150, 12), obj.estrella,
];
export const META = { name: 'árbol', x: lvl.goalX, test: (p) => p.x >= lvl.goalX && p.onGround && p.y >= lvl.arbol.y - 1 };
export const VUELTA = [
  ventana(3), suelo('plaza', 162, 12), obj.estrella, suelo('pesebre', 146, 12), obj.nino, suelo('bajo Chif', 123, 12), cruza('entra al hielo', h1, -1),
  hielo(obj.natilla), hielo(cruza('sale del hielo', h0, -1)), suelo('tejado D', 81, 9), suelo('tejado C', 70, 7), obj.bunuelos,
  suelo('tejado B', 56, 8), suelo('tejado A', 44, 9), suelo('su calle', 36, 12), obj.bolas, ventana(0), suelo('inicio', 3, 12),
];
export { vela, solveTargets, enHielo };
