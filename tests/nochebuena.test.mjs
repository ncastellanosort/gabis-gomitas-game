// Nivel 5 · La Nochebuena de Gabis: ruta con la física real y partida completa.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { Game, STEP } from '../src/game.js';
import { FALLA_AGUANTA, FALLA_VUELVE } from '../src/navidad/nochebuena-logica.js';
import { lvl, NORMAL, HIELO, IDA, META, guirnaldas, solveTargets } from './nochebuena-ruta.mjs';

const T = CONFIG.texts.nochebuena;
const NADA = { left: false, right: false, jump: false };
const nueva = () => {
  const eventos = [];
  const g = new Game(CONFIG, lvl, (n, d) => eventos.push({ n, d }));
  g.start();
  return { g, eventos, hubo: (n) => eventos.filter((e) => e.n === n).length };
};
const corre = (g, input, s) => { for (let i = 0; i < s / STEP; i++) g.step(STEP, input); };

let ruta;
test('nivel 5: se puede completar', () => {
  guirnaldas(0, 1, 2, 3);
  ruta = solveTargets(lvl, NORMAL, [...IDA, META]);
  assert.ok(ruta.ok, `tramo imposible: ${ruta.failed}`);
  console.log(`   ruta directa: ${(ruta.inputs.length * STEP).toFixed(0)} s`);
});

test('nivel 5: partida completa, final, carta, paseo libre y reinicio', () => {
  const { g, eventos, hubo } = nueva();
  assert.equal(g.count, 0);
  assert.ok(g.npc.hidden, 'él está escondido');
  assert.ok(g.nb.guirnaldas.every((x) => !x.on));
  const ultimo = [];
  for (const leg of ruta.legs) {
    for (const i of leg.inputs) g.step(STEP, i);
    assert.equal(g.respawnT, 0, `no se cae en ${leg.name}`);
    if (leg.name === 'entra al hielo') assert.equal(g.player.p, HIELO, 'en el hielo resbala');
    if (leg.name === 'sale del hielo') assert.equal(g.player.p, NORMAL, 'afuera ya no');
    if (leg.name === 'chif') {
      assert.equal(g.nb.guirnaldas[3].on, false);
      assert.equal(g.mod.actionLabel(g), T.desenredar);
      assert.equal(g.examine(), true, 'lo desenreda');
      assert.equal(g.examine(), false, 'una sola vez');
      assert.equal(g.nb.guirnaldas[3].on, true, 'y prende el puente de luces');
    }
    ultimo.push(leg.name);
  }
  assert.equal(g.count, 5, `recogió los 5 (${ultimo.join(', ')})`);
  assert.ok(g.nb.nino, 'el Niño Dios quedó en el pesebre');
  assert.deepEqual(g.nb.ventanas, [true, true, true, false]);
  assert.ok(g.nb.zonas.every((z) => z > 0.3), 'cada zona se va prendiendo');
  assert.equal(hubo('carta'), 3, 'cada ventana abre su carta');
  assert.deepEqual(eventos.filter((e) => e.n === 'carta').map((e) => e.d.cartas[0].foto), ['bolsas', 'vestido', 'reloj'], 'en orden');
  assert.deepEqual(g.mod.cartas(g).map((c) => c.foto), ['regalos', 'este24'], 'la que faltó sale en el final, antes de la última');
  assert.equal(hubo('piece'), 5);
  assert.equal(hubo('allPieces'), 1);
  assert.ok(g.nb.faroles.filter(Boolean).length >= 9);
  assert.equal(g.state, 'ending');

  corre(g, { left: true, jump: true, right: false }, 30);
  assert.equal(hubo('bigText'), 1);
  assert.equal(hubo('letter'), 1);
  assert.equal(g.nb.estrella, 1, 'la estrella llegó arriba');
  assert.equal(g.nb.arbol, 1);
  assert.equal(g.npc.hidden, false, 'él sale a confesar');
  assert.equal(g.lastSaid.him, T.final.el);
  assert.ok(g.arya.sit);
  assert.equal(g.state, 'ending', 'espera a que lea la carta');
  assert.equal(g.letterRead(), true);
  assert.equal(g.state, 'won');
  assert.equal(eventos.at(-1).d.mode, 'nochebuena');
  corre(g, NADA, 1);
  assert.equal(g.freeRoam(), true);
  const x = g.player.x;
  corre(g, { ...NADA, left: true }, 2);
  assert.ok(g.player.x < x - 60, 'camina libre');
  corre(g, { ...NADA, right: true }, 5);
  assert.equal(hubo('endingStart'), 1, 'el final no se repite');

  g.start();
  assert.equal(g.count, 0);
  assert.equal(g.ending, null);
  assert.ok(g.nb.zonas.every((z) => z === 0) && !g.nb.chif && !g.nb.nino && g.nb.estrella === null && g.nb.arbol === 0);
  assert.ok(g.nb.guirnaldas.every((q) => !q.on) && g.npc.hidden);
});

test('nivel 5: sin todos los objetos el árbol no se prende y dice qué falta', () => {
  const { g, hubo } = nueva();
  g.collectGomita(g.gomitas[0]);
  g.collectGomita(g.gomitas[1]);
  g.collectGomita(g.gomitas[4]);
  g.player.reset(lvl.goalX - 20, lvl.arbol.y);
  corre(g, { ...NADA, right: true }, 1);
  assert.equal(g.state, 'playing');
  assert.equal(hubo('missing'), 1);
  assert.equal(g.bubbles.her.text, 'Al árbol todavía le falta: la natilla y el Niño Dios.');
});

test('nivel 5: la guirnalda con mal contacto se apaga con ella encima, y vuelve', () => {
  const { g, hubo } = nueva();
  const e = lvl.enchufes[2];
  const th = lvl.thoughts[2];
  g.player.reset(e.x, e.y);
  corre(g, NADA, 0.1);
  assert.ok(g.nb.guirnaldas[2].on);
  g.player.safeX = e.x;
  g.player.safeY = e.y;
  g.player.x = th.x;
  g.player.y = th.y;
  corre(g, NADA, FALLA_AGUANTA - 0.2);
  assert.equal(g.player.y, th.y, 'sostiene');
  corre(g, NADA, 0.3);
  assert.equal(hubo('apagon'), 1);
  corre(g, NADA, FALLA_VUELVE + 1.5);
  assert.ok(g.nb.guirnaldas[2].on, 'vuelve a prender');
  assert.equal(Math.round(g.player.x), Math.round(e.x), 'reaparece en el tejado');
});

test('nivel 5: una ventana ya vista se puede volver a leer, y con todas vistas el final trae solo la última carta', () => {
  const { g, eventos, hubo } = nueva();
  lvl.ventanas.forEach((v, i) => {
    g.player.reset(v.x, v.y);
    corre(g, NADA, 1);
    assert.equal(hubo('carta'), i + 1);
  });
  corre(g, NADA, 2);
  assert.equal(hubo('carta'), 4, 'no se repite sola');
  assert.equal(g.mod.actionLabel(g), T.verRecuerdo);
  assert.equal(g.examine(), true);
  assert.equal(eventos.at(-1).d.cartas[0], T.recuerdos[3]);
  assert.deepEqual(g.mod.cartas(g), [T.letter]);
  assert.equal(new Set([...T.recuerdos, T.letter].map((c) => c.foto)).size, 5, 'una foto distinta por carta');
});
