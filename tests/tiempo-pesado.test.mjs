// Nivel 3: se llega a todo aun sin ningún pedacito
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TILE } from '../src/level.js';
import { createTiempoLevel } from '../src/levels/tiempo.js';
import { Player } from '../src/player.js';
import { Game } from '../src/game.js';
import { solveTargets, search, snap, touches } from './solver.mjs';

const tiempo = createTiempoLevel();

// La física cambia con los pedacitos que lleva (igual que en el juego).
const phys = (n) => new Game(CONFIG, tiempo).physicsFor(n);
const atMirador = (p) => p.x >= tiempo.goalX && p.onGround;

test('nivel 3: aun sin ningún pedacito (lo más pesado) se llega a todo, ida y vuelta', () => {
  const heavy = phys(0);
  assert.ok(heavy.maxSpeed < CONFIG.physics.maxSpeed && heavy.jump < CONFIG.physics.jump, 'sin pedacitos pesa más');
  assert.equal(phys(2), CONFIG.physics, 'con dos pedacitos, la física normal');
  const ida = solveTargets(tiempo, heavy, [
    ...tiempo.gomitas.map((g) => ({ name: g.kind, x: g.x, test: touches(g) })),
    { name: 'mirador', x: tiempo.goalX, test: atMirador },
  ]);
  assert.ok(ida.ok, `con la física pesada no se llega a: ${ida.failed}`);
  const p = new Player(tiempo, heavy);
  p.reset(tiempo.goalX + 20, 11 * TILE);
  let state = snap(p);
  for (const g of [...tiempo.gomitas].reverse()) {
    const res = search(tiempo, heavy, state, touches(g), { minX: g.x - 260, maxX: state[0] + 260 });
    assert.ok(res, `no se puede volver al pedacito ${g.kind}`);
    state = res.end;
  }
});
