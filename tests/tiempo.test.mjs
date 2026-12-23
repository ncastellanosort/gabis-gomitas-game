// Nivel 3 · Un tiempo para mí
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TILE } from '../src/level.js';
import { createTiempoLevel } from '../src/levels/tiempo.js';
import { Game, STEP, THOUGHT_HOLD, THOUGHT_OFF } from '../src/game.js';
import { NONE, run, aryaCerca } from './comun.mjs';
import { solveTargets, touches } from './solver.mjs';

const tiempo = createTiempoLevel();

const TT = CONFIG.texts.tiempo;
// La física cambia con los pedacitos que lleva (igual que en el juego).
const phys = (n) => new Game(CONFIG, tiempo).physicsFor(n);
const onMirror = (p) => Math.abs(p.x - tiempo.mirror.x) < 10 && p.onGround && Math.abs(p.y - tiempo.mirror.y) < 1;
const atMirador = (p) => p.x >= tiempo.goalX && p.onGround;

let calmRoute;
test('nivel 3: se puede completar (pedacitos, reflejo y mirador) con la física de cada momento', () => {
  const [paleta, jazz, baile, musica, lienzo] = tiempo.gomitas;
  calmRoute = solveTargets(tiempo, CONFIG.physics, [
    { name: 'paleta', x: paleta.x, test: touches(paleta), physics: phys(0) },
    { name: 'jazz', x: jazz.x, test: touches(jazz), physics: phys(1) },
    { name: 'reflejo', x: tiempo.mirror.x, test: onMirror, physics: phys(2) },
    { name: 'baile', x: baile.x, test: touches(baile), physics: phys(2) },
    { name: 'musica', x: musica.x, test: touches(musica), physics: phys(3) },
    { name: 'lienzo', x: lienzo.x, test: touches(lienzo), physics: phys(4) },
    { name: 'mirador', x: tiempo.goalX, test: atMirador, physics: phys(5) },
  ]);
  assert.ok(calmRoute.ok, `tramo imposible: ${calmRoute.failed}`);
});

test('nivel 3: partida completa: color, pensamientos, reflejo, carta y paseo libre', () => {
  const events = [];
  const game = new Game(CONFIG, tiempo, (name, data) => events.push({ name, data }));
  game.start();
  assert.equal(game.mood, 0);
  assert.equal(game.player.p.maxSpeed, CONFIG.physics.maxSpeed * CONFIG.tiempo.heavy[0].speed, 'empieza pesada');
  assert.ok(game.npc.hidden, 'él no camina con ella');
  const moods = [game.mood];
  const said = new Set();
  let dialogLines = 0;
  for (const leg of calmRoute.legs) {
    for (const input of leg.inputs) {
      game.step(STEP, input);
      if (game.mood !== moods.at(-1)) moods.push(game.mood);
      if (game.bubbles.her) said.add(game.bubbles.her.text);
    }
    if (leg.name === 'reflejo') {
      assert.ok(game.dialog, 'su reflejo le habla en el lago');
      assert.deepEqual(events.filter((e) => e.name === 'talk').at(-1).data, { who: 'her', closeup: true }, 'en primer plano');
      dialogLines = 1;
      while (game.advanceDialog()) dialogLines++;
      assert.equal(dialogLines, TT.mirror.length, 'se leen todas las líneas');
      assert.ok(events.some((e) => e.name === 'talk' && e.data.who === 'reflejo'), 'habla el reflejo');
      assert.equal(game.dialog, null);
    }
    if (leg.name === 'jazz') assert.equal(game.player.p, CONFIG.physics, 'con dos pedacitos ya no pesa caminar');
  }
  assert.equal(game.count, 5, 'recoge los 5 pedacitos');
  assert.deepEqual(moods, [0, 1, 2, 3, 4, 5], 'el ánimo cambia con cada pedacito');
  assert.equal(events.filter((e) => e.name === 'piece').length, 5);
  for (const line of TT.thoughts) assert.ok(said.has(line), `dice el pensamiento «${line}»`);
  assert.ok(said.has(TT.moments[2]), 'lo ve de lejos y lo dice');
  assert.equal(events.filter((e) => e.name === 'mirror').length, 1, 'el reflejo habla una sola vez');
  assert.equal(game.state, 'ending', 'el final empieza en el mirador');
  assert.ok(game.color > 0.5, 'el mundo ya tiene color');

  run(game, { left: true, jump: true }, 14);
  assert.ok(game.ending.dawn && game.color > 0.98, 'amanece y el mundo queda a todo color');
  assert.equal(events.filter((e) => e.name === 'letter').length, 1, 'aparece la carta');
  assert.equal(game.state, 'ending', 'el final espera a que ella lea la carta');
  assert.ok(Math.abs(game.player.x - (tiempo.bench.x - 22)) < 4, 'ella está junto a la banca');
  assert.ok(game.arya.sit, 'Arya se sienta a su lado');
  assert.equal(game.freeRoam(), false, 'no se puede salir antes de leer la carta');
  assert.equal(game.letterRead(), true);
  assert.equal(game.letterRead(), false, 'la carta se cierra una vez');
  assert.equal(game.state, 'won');
  const won = events.filter((e) => e.name === 'won');
  assert.equal(won.length, 1);
  assert.equal(won[0].data.mode, 'tiempo');

  // «Quedarme un rato más»: vuelve a caminar y el final no se repite.
  assert.equal(game.freeRoam(), true);
  assert.equal(game.state, 'playing');
  const x0 = game.player.x;
  run(game, { left: true }, 2);
  assert.ok(game.player.x < x0 - 60, 'camina libre');
  run(game, { right: true }, 4);
  assert.equal(events.filter((e) => e.name === 'endingStart').length, 1, 'el final no se repite');
  assert.equal(game.state, 'playing');

  game.start();
  assert.equal(game.count, 0);
  assert.equal(game.color, 0);
  assert.equal(game.ending, null);
  assert.equal(game.free, false);
  assert.equal(game.mirrorDone, false);
  assert.ok(game.thoughts.every((th) => th.state === 'on' && !th.said));
  assert.equal(game.player.p.maxSpeed, CONFIG.physics.maxSpeed * CONFIG.tiempo.heavy[0].speed, 'vuelve a empezar pesada');
});

test('nivel 3: las nubes de pensamiento se deshacen si se queda encima, y vuelven', () => {
  const game = new Game(CONFIG, tiempo);
  game.start();
  const th = tiempo.thoughts[0];
  game.player.reset(th.x, th.y);
  run(game, NONE, 0.5);
  assert.equal(game.player.y, th.y, 'la nube la sostiene');
  assert.equal(game.bubbles.her?.text, TT.thoughts[th.line], 'dice lo que piensa');
  run(game, NONE, THOUGHT_HOLD);
  assert.equal(game.thoughts[0].state, 'off', 'el pensamiento pasa');
  assert.equal(game.player.y, 12 * TILE, 'ella cae al suelo, sin mojarse');
  assert.equal(game.respawnT, 0);
  run(game, NONE, THOUGHT_OFF + 0.2);
  assert.equal(game.thoughts[0].state, 'on', 'la nube vuelve');
  assert.notEqual(game.player.safeY, th.y, 'una nube no sirve de punto para reaparecer');
});

test('nivel 3: llegar al mirador sin todos los pedacitos no termina el nivel', () => {
  const events = [];
  const game = new Game(CONFIG, tiempo, (name, data) => events.push({ name, data }));
  game.start();
  game.player.reset(tiempo.goalX - 20, 11 * TILE);
  run(game, { right: true }, 2);
  assert.equal(game.state, 'playing');
  assert.equal(game.ending, null);
  assert.ok(events.some((e) => e.name === 'missing' && e.data.missing === 5));
  assert.equal(game.bubbles.her?.text, TT.missing, 'ella siente que le falta algo');
});


test('Arya acompaña sin quedarse atrás', () => aryaCerca(tiempo, calmRoute.inputs));
