// Nivel 1: volver atrás por lo que falte
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TILE } from '../src/level.js';
import { createGomitasLevel } from '../src/levels/gomitas.js';
import { Player } from '../src/player.js';
import { search, snap, touches } from './solver.mjs';

const level = createGomitasLevel();

test('se puede volver atrás desde la meta hasta cada gomita', () => {
  const p = new Player(level, CONFIG.physics);
  p.reset(level.goalX + 40, 12 * TILE);
  let state = snap(p);
  for (const g of [...level.gomitas].reverse()) {
    const res = search(level, CONFIG.physics, state, touches(g), { minX: g.x - 260, maxX: state[0] + 260 });
    assert.ok(res, `no se puede volver a la gomita en x=${g.x}`);
    state = res.end;
  }
});
