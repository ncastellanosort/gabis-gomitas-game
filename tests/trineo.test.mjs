// Pruebas del nivel 4 (El trineo de Arya) sin navegador, con un piloto automático.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { createTrineoLevel, HOUSES, STARS_PER_LEG } from '../src/levels/trineo.js';
import { Game, STEP } from '../src/game.js';
import { landing, chimneyX, TOP, LOW, actionLabel } from '../src/navidad/trineo-logica.js';

const level = createTrineoLevel();
const TX = CONFIG.texts.trineo;
const NONE = { left: false, right: false, jump: false };
const make = () => {
  const events = [];
  const game = new Game(CONFIG, level, (name, data) => events.push({ name, data }));
  game.start();
  return { game, events, of: (n) => events.filter((e) => e.name === n) };
};
// Vuela hacia la altura `want(game)` hasta que `until` sea verdad; `aim`: suelta los regalos a tiempo.
function fly(game, until, { aim = true, want = () => 90, max = 240, input = {} } = {}) {
  let t = 0;
  for (; t < max && !until(game); t += STEP) {
    const goal = want(game);
    const up = game.player.y + game.tr.vy * 0.25 > goal;
    const h = game.tr.home;
    if (aim && h && !h.done && !game.tr.gifts.length && Math.abs(landing(game) - chimneyX(h)) < 3) game.examine();
    game.step(STEP, { ...NONE, jump: up, ...input });
    assert.ok(game.player.y >= TOP && game.player.y <= LOW + 14, `altura fuera de rango: ${game.player.y}`);
  }
  assert.ok(until(game), `no terminó en ${max}s (entregas ${game.count}, x ${game.player.x | 0})`);
  return t;
}
const inEnding = (g) => g.state === 'ending';
// Persigue la estrellita o el aro que viene.
const chase = (g) => {
  const next = [...g.hearts.filter((s) => !s.collected), ...g.tr.rings.filter((r) => !r.hit)]
    .filter((s) => s.x > g.player.x - 10 && s.x < g.player.x + 260).sort((a, b) => a.x - b.x)[0];
  return next ? next.y + 10 : 90;
};

test('trineo: partida completa con piloto automático, carta y vuelta juntos', () => {
  const { game, of } = make();
  assert.equal(game.mood, 3, 'nadie empieza brava');
  const secs = fly(game, inEnding, { want: chase });
  console.log(`   ruta: ${secs.toFixed(0)}s, estrellitas ${game.heartCount}/${game.hearts.length}`);
  assert.ok(secs > 45 && secs < 150, `dura ${secs}s`);
  assert.equal(game.count, 5);
  assert.deepEqual(of('piece').map((e) => e.data.kind), HOUSES, 'una entrega por casa, en orden');
  assert.equal(of('tr-fallo').length, 0);
  assert.equal(of('tr-tramo').length, 2, 'se anuncian la tormenta y la aurora');
  assert.ok(game.heartCount > game.hearts.length * 0.7, 'casi todas las estrellitas se alcanzan');
  assert.ok(of('tr-turbo').length > 0, 'los aros dan turbo');
  assert.equal(game.hearts.length, (HOUSES.length + 1) * STARS_PER_LEG);

  assert.equal(game.freeRoam(), false);
  for (let i = 0; i < 24 / STEP; i++) game.step(STEP, { left: true, jump: true, right: false });
  assert.equal(of('endingStart').length, 1);
  assert.equal(of('bigText').length, 1);
  assert.equal(of('letter').length, 1);
  assert.equal(game.state, 'ending', 'espera a que lea la carta');
  assert.ok(Math.abs(game.player.x - game.npc.x) < 34, 'ella termina a su lado');
  assert.equal(game.letterRead(), true);
  assert.equal(game.state, 'won');
  assert.equal(of('won')[0].data.mode, 'trineo');

  assert.equal(game.freeRoam(), true);
  const x0 = game.player.x;
  for (let i = 0; i < 30 / STEP; i++) game.step(STEP, NONE);
  assert.equal(game.state, 'playing');
  assert.ok(game.tr.him && game.npc.hidden, 'él va en el trineo');
  assert.ok(game.player.x > x0 + 2000 && game.player.y <= LOW + 1, 'vuelan libres');
  assert.equal(of('endingStart').length, 1, 'el final no se repite');

  game.start();
  assert.deepEqual([game.count, game.heartCount, game.tr.him, game.ending, game.tr.homes.length], [0, 0, false, null, 1]);
  assert.equal(game.tr.home.kind, 'chif');
});

test('trineo: si falla, la casa vuelve a aparecer y se puede acertar', () => {
  const { game, of } = make();
  const first = game.tr.home;
  fly(game, (g) => g.tr.home !== first, { aim: false });
  assert.equal(of('tr-fallo').length, 1);
  assert.equal(game.count, 0);
  assert.equal(game.tr.home.kind, 'chif', 'el mismo personaje espera más adelante');
  assert.ok(game.tr.home.x > first.x);
  assert.equal(game.bubbles.chif.text, TX.miss.chif);
  fly(game, inEnding, {});
  assert.equal(game.count, 5);
});

test('trineo: soltar regalos a lo loco no rompe nada y se puede terminar', () => {
  const { game, of } = make();
  let n = 0;
  fly(game, inEnding, { aim: false, want: (g) => { if (++n % 90 === 0) g.examine(); return 80; } });
  assert.equal(game.count, 5);
  assert.equal(of('piece').length, 5);
});

test('trineo: sin tocar nada también se llega al final (Arya ayuda)', () => {
  for (const input of [NONE, { ...NONE, jump: true }, { ...NONE, left: true }, { ...NONE, right: true }]) {
    const { game, of } = make();
    let t = 0;
    for (; t < 420 && game.state === 'playing'; t += STEP) game.step(STEP, input);
    assert.equal(game.state, 'ending', `bloqueado con ${JSON.stringify(input)}`);
    assert.equal(game.count, 5);
    assert.ok(of('talk').some((e) => e.data.who === 'arya'));
  }
});

test('trineo: chocar con una nube frena un momento y sigue', () => {
  const { game, of } = make();
  fly(game, () => of('tr-nube').length > 0, { aim: true, want: (g) => {
    const o = g.tr.obs.find((q) => !q.hit && q.x > g.player.x);
    return o ? o.y + 9 : 90;
  } });
  for (let i = 0; i < 0.7 / STEP; i++) game.step(STEP, NONE);
  assert.ok(game.tr.speed < 75, 'frena');
  const x = game.player.x;
  for (let i = 0; i < 2.5 / STEP; i++) game.step(STEP, NONE);
  assert.ok(game.player.x > x + 150 && game.tr.speed > 95, 'recupera la velocidad');
  assert.equal(game.state, 'playing');
});

test('trineo: el botón de soltar sale solo cerca de la casa, y tocar el cielo también suelta', () => {
  const { game, of } = make();
  assert.equal(actionLabel(game), '');
  fly(game, (g) => g.tr.home.x - g.player.x < 180, { aim: false });
  assert.equal(actionLabel(game), TX.action);
  assert.equal(game.tapAt(0, 0), true);
  assert.equal(game.tapAt(0, 0), false, 'uno a la vez');
  assert.equal(of('tr-soltar').length, 1);
});

test('trineo: hay texto para cada casa', () => {
  for (const k of HOUSES) for (const set of ['spot', 'thanks', 'miss', 'pieces']) assert.ok(TX[set][k], `${set}.${k}`);
});
