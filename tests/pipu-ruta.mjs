// Rutas y puntos del mapa del nivel 2, para pipu-mapa*.test.mjs.
import { CONFIG } from '../src/config.js';
import { TILE, GROUND } from '../src/level.js';
import { createPipuLevel, PIPU_ZONES } from '../src/levels/pipu.js';
import { Player } from '../src/player.js';
import { STEP } from '../src/game.js';
import { search, snap, touches } from './solver.mjs';

export const P = CONFIG.physics;
export const G = GROUND * TILE;
export const px = (c) => c * TILE + TILE / 2;
export const zoneX = (name) => [PIPU_ZONES[name][0] * TILE, (PIPU_ZONES[name][1] + 1) * TILE];
export const inZone = (x, name) => { const [a, b] = zoneX(name); return x >= a && x < b; };

// ---- Objetivos para el buscador de rutas ----
export const stand = (x, y, r = 10) => (p) => Math.abs(p.x - x) < r && p.onGround && Math.abs(p.y - y) < 1;
export const still = (x, y, r = 12) => (p) => stand(x, y, r)(p) && Math.abs(p.vx) < 1 && !p.jumpHeld;
export const clueT = (c, name = c.kind + (c.piece != null ? ` ${c.piece}` : '')) => ({ name, x: c.x, test: touches(c) });
export const at = (name, x, y, r) => ({ name, x, test: stand(x, y, r) });

// Recorre los objetivos en orden desde un estado, con búsquedas acotadas por tramo.
export function route(level, from, targets) {
  let state = from;
  const legs = [];
  for (const t of targets) {
    const x0 = state[0];
    const t0 = Date.now();
    const res = search(level, P, state, t.test, { minX: Math.min(x0, t.x) - 220, maxX: Math.max(x0, t.x) + 220 });
    if (!res) return { ok: false, failed: t.name, legs };
    legs.push({ name: t.name, s: res.inputs.length * STEP, ms: Date.now() - t0 });
    state = res.end;
  }
  return { ok: true, legs, end: state };
}
export const startState = (level, x, y) => { const p = new Player(level, P); p.reset(x, y); return snap(p); };
export const log = (r) => console.log('   ', r.legs.map((l) => `${l.name} ${l.s.toFixed(1)}s`).join(' · '));

export function build(doorOpen) {
  const L = createPipuLevel();
  L.doorGate = () => !doorOpen; // true = cerrada (sólida)
  return L;
}

export const ref = createPipuLevel();
export const byKind = (L, kind, piece) => L.clues.find((c) => c.kind === kind && (piece == null || c.piece === piece));
export const station = (L, id) => L.stations.find((s) => s.id === id);

// Puntos del sendero con la bifurcación
export const FORK = { x: px(139), y: G }; // antes de la escalerita
export const WALL_TOP = { x: px(162), y: 7 * TILE }; // camino de arriba, encima de la pared del callejón
