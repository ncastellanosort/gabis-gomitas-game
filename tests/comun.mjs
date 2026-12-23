// Utilidades compartidas por las pruebas.
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { Game, STEP } from '../src/game.js';

export const NONE = { left: false, right: false, jump: false };
export const run = (game, input, seconds) => { for (let i = 0; i < seconds / STEP; i++) game.step(STEP, input); };

// Arya acompaña todo el recorrido sin quedarse atrás.
export function aryaCerca(lvl, inputs) {
  const game = new Game(CONFIG, lvl);
  game.start();
  let far = 0;
  let busy = 0; // tras sus travesuras, Arya tiene un par de segundos para alcanzarla
  for (const input of inputs) {
    game.step(STEP, input);
    if (game.state !== 'playing') break;
    busy = game.arya.override ? 2 : busy - STEP;
    if (busy <= 0 && game.respawnT <= 0) far = Math.max(far, Math.hypot(game.arya.x - game.player.x, game.arya.y - game.player.y));
  }
  assert.ok(far < 60, `Arya se alejó ${far.toFixed(0)}px en ${lvl.id}`);
}
