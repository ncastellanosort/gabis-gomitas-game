// Nivel 5 en primera persona: un robot lo juega completo con los mismos controles que ella.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { Game, STEP } from '../src/game.js';
import { MAPA, createBarrioLevel } from '../src/levels/barrio.js';
import { campo, siguientePaso, ang, solida, metas, lugar } from '../src/navidad/barrio-logica.js';

const T = CONFIG.texts.barrio;
const NADA = { left: false, right: false, up: false, down: false, jump: false };
function nueva() {
  const ev = [];
  const g = new Game(CONFIG, createBarrioLevel(), (name, data) => ev.push({ name, data }));
  g.setView(320, 180);
  g.start();
  return { g, ev, cuantos: (n) => ev.filter((e) => e.name === n).length };
}
const hacia = (s, p) => ang(Math.atan2(p.y - s.y, p.x - s.x) - s.a);
const girar = (da) => ({ ...NADA, left: da < -0.06, right: da > 0.06 });
// Camina con las teclas hasta estar a `cerca` de p y mirándolo.
function ir(g, p, cerca = 1.1, max = 90) {
  const s = g.fp, D = campo(g, p);
  for (let i = 0; i < max / STEP; i++) {
    if (g.state !== 'playing') return true;
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < cerca) {
      if (Math.abs(hacia(s, p)) < 0.15 && Math.hypot(s.vx, s.vy) < 0.4) return true;
      g.step(STEP, girar(hacia(s, p)));
      continue;
    }
    const n = d < 1.6 ? p : siguientePaso(g, D, s) || p;
    const da = hacia(s, n);
    g.step(STEP, { ...girar(da), up: Math.abs(da) < 0.5 });
  }
  return false;
}
const esperar = (g, seg) => { for (let i = 0; i < seg / STEP; i++) g.step(STEP, NADA); };
const usar = (g, p, texto, cerca) => {
  assert.ok(ir(g, p, cerca), `no llegó a: ${texto}`);
  assert.equal(g.mod.actionLabel(g), texto);
  assert.ok(g.examine());
};

test('el mapa está completo y cerrado', () => {
  assert.ok(MAPA.every((f) => f.length === MAPA[0].length));
  const { g } = nueva(), L = g.level;
  for (let c = 0; c < L.ancho; c++) for (const f of [0, L.alto - 1]) assert.ok(solida(g, c + 0.5, f + 0.5));
  for (let f = 0; f < L.alto; f++) for (const c of [0, L.ancho - 1]) assert.ok(solida(g, c + 0.5, f + 0.5));
  for (const ch of ['1', '2', '3', 'B', 'R', 'E', 'A', 'C', 'O', 'N', 'P', 'V']) assert.equal(L.cosas[ch]?.length, 1, ch);
});

test('se llega caminando a todas las velitas, faroles y cartas, y el garaje empieza cerrado', () => {
  const { g } = nueva(), L = g.level, D = campo(g, g.fp);
  const en = (p) => D[Math.floor(p.y) * L.ancho + Math.floor(p.x)];
  for (const v of L.cosas['*']) assert.ok(en(v) < 99, `velita ${v.x},${v.y}`);
  for (const q of L.cuadros) assert.ok(en({ x: q.x + q.nx * 0.5, y: q.y + q.ny * 0.5 }) < 99, `carta ${q.c},${q.f}`);
  for (const f of L.cosas.L) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => en({ x: f.x + a, y: f.y + b }) < 99));
  assert.equal(en(L.uno('E')), Infinity);
  g.fp.puerta = true;
  assert.ok(campo(g, g.fp)[Math.floor(L.uno('E').y) * L.ancho + Math.floor(L.uno('E').x)] < 99);
});

test('una partida completa: las 5 cosas, las 4 cartas, el final y el paseo', () => {
  const { g, ev, cuantos } = nueva(), L = g.level, s = g.fp, A = T.accion;
  esperar(g, 1);
  usar(g, L.uno('2'), A.caja);
  assert.equal(g.count, 0);
  usar(g, L.uno('1'), A.caja);
  assert.equal(g.count, 1);
  // La carta de su cuarto se abre al pararse a mirarla
  for (const [i, q] of L.cuadros.entries()) {
    const D = { x: q.x + q.nx * 0.9, y: q.y + q.ny * 0.9 };
    assert.ok(ir(g, D, 0.35), `carta ${i}`);
    for (let k = 0; k < 3 / STEP && !s.cuadros[i]; k++) g.step(STEP, girar(hacia(s, q)));
    esperar(g, 1);
    assert.equal(cuantos('carta'), i + 1);
  }
  usar(g, L.uno('B'), A.bunuelos);
  const pipu = () => ({ x: s.pipu.x, y: L.uno('P').y });
  const hastaPipu = () => { for (let i = 0; i < 20 && g.mod.actionLabel(g) !== A.pipu; i++) ir(g, pipu(), 1.4, 3); assert.equal(g.mod.actionLabel(g), A.pipu); g.examine(); };
  hastaPipu();
  assert.ok(s.pipu.pidio && !L.x);
  assert.ok(metas(g).some((m) => m.id === 'bufanda'));
  usar(g, L.uno('V'), A.bufanda, 1.3);
  hastaPipu();
  assert.equal(g.count, 3);
  assert.ok(!s.puerta);
  usar(g, L.uno('C'), A.chif);
  g.examine(); g.examine();
  assert.equal(g.count, 4);
  esperar(g, 3);
  assert.ok(s.puerta, 'el garaje se abre con 4 cosas');
  usar(g, L.uno('N'), A.nino, 1.5);
  assert.ok(s.nino);
  usar(g, L.uno('E'), A.estrella);
  assert.equal(g.count, 5);
  ir(g, L.uno('A'), 2);
  assert.equal(g.state, 'ending');
  for (const w of [s.x, s.y, s.a]) assert.ok(Number.isFinite(w));
  esperar(g, 27);
  assert.equal(cuantos('bigText'), 1);
  assert.equal(cuantos('letter'), 1);
  assert.deepEqual(g.mod.cartas(g), [T.letter], 'las cartas ya leídas no se repiten');
  assert.ok(Math.abs(hacia(s, s.him)) < 0.05, 'termina mirándolo a él');
  assert.ok(g.letterRead());
  // Falta el regalo de verdad: cierra los ojos y espera a que él le entregue la cajita
  assert.equal(cuantos('won'), 0);
  const oye = (seg) => { const d = new Set(); for (let i = 0; i < seg / STEP; i++) { g.step(STEP, NADA); if (g.bubbles.him) d.add(g.bubbles.him.text); } return [...d]; };
  const R = T.regalo;
  assert.deepEqual(oye(13), R.dice);
  assert.ok(!g.examine(), 'el botón no sale antes de tiempo');
  esperar(g, 300);
  assert.equal(g.ending.regalo.ojos, 1);
  assert.equal(cuantos('won'), 0, 'espera a oscuras');
  assert.equal(ev.filter((e) => e.name === 'musica').at(-1).data.cual, null, 'a oscuras se apaga la música');
  assert.ok(cuantos('latido') > 200);
  assert.equal(g.mod.actionLabel(g), R.boton);
  assert.ok(g.examine());
  assert.ok(!g.examine(), 'un doble toque no se salta nada');
  // La cajita del juego espera cerrada a que ella abra la de verdad
  assert.deepEqual(oye(11.5), R.cajita);
  assert.equal(g.ending.regalo.ojos, 0);
  assert.ok(!g.mod.espera(g) || g.mod.actionLabel(g) === R.boton2);
  esperar(g, 300);
  assert.equal(cuantos('cajita'), 0, 'espera a que ella abra la suya');
  assert.ok(g.bubbles.him, 'la instrucción sigue a la vista mientras espera');
  assert.equal(g.mod.actionLabel(g), R.boton2);
  assert.ok(g.examine());
  assert.deepEqual(oye(13), R.corazon);
  assert.equal(cuantos('corazonOro'), 1);
  assert.equal(ev.filter((e) => e.name === 'musica').at(-1).data.cual, R.musica, 'vuelve la música');
  assert.equal(cuantos('won'), 0);
  esperar(g, 2);
  assert.equal(cuantos('won'), 1);
  assert.equal(ev.at(-1).name, 'won');
  assert.ok(g.freeRoam());
  ir(g, L.inicio, 0.6);
  assert.ok(Math.hypot(s.x - L.inicio.x, s.y - L.inicio.y) < 0.7);
});

test('sin leer ninguna carta, el final las muestra todas en orden', () => {
  const { g } = nueva();
  assert.deepEqual(g.mod.cartas(g).map((c) => c.foto), [...T.recuerdos, T.letter].map((c) => c.foto));
});

test('desde cualquier lado del árbol, el final cabe en la plaza', () => {
  for (let k = 0; k < 8; k++) {
    const { g } = nueva(), s = g.fp, ar = g.level.uno('A'), a = (k / 8) * Math.PI * 2;
    g.gomitas.forEach((o) => { o.collected = true; });
    g.count = 5;
    s.x = ar.x + Math.cos(a) * 2.6; s.y = ar.y + Math.sin(a) * 2.6;
    g.step(STEP, NADA);
    assert.equal(g.state, 'ending');
    for (const [d, l] of [[0, 0], [1.9, 0], [2.4, 1.5], [2.4, -1.6], [2.6, 0.95]]) { const p = lugar(g, d, l); assert.ok(!solida(g, p.x, p.y), `lado ${k}`); }
  }
});

test('Arya la lleva hasta cada cosa: basta con seguirla', () => {
  const { g } = nueva(), s = g.fp, vistas = new Set();
  for (let i = 0; i < 400 / STEP && g.count < 4; i++) {
    const a = s.arya, d = Math.hypot(a.x - s.x, a.y - s.y), da = hacia(s, a);
    if (i % 12 === 0) { // usa solo lo que sirve para avanzar
      const l = g.mod.actionLabel(g), A = T.accion;
      if ([A.caja, A.bunuelos, A.pipu, A.bufanda, A.chif, A.nino].includes(l)) { g.examine(); vistas.add(l); }
    }
    const n = d < 1.6 ? a : siguientePaso(g, campoDe(g, a), s) || a;
    const dn = hacia(s, n);
    // Al llegar mira la meta, como haría cualquiera
    const m = s.meta, cerca = m && Math.hypot(m.x - s.x, m.y - s.y) < 1.9;
    const mira = m?.id === 'pipu' ? { x: s.pipu.x, y: g.level.uno('P').y } : m;
    if (cerca || (mira && Math.hypot(mira.x - s.x, mira.y - s.y) < 1.6)) { const dm = hacia(s, mira); g.step(STEP, { ...girar(dm), up: Math.abs(dm) < 0.4 && Math.hypot(mira.x - s.x, mira.y - s.y) > 1 }); } else g.step(STEP, { ...girar(d > 0.9 ? dn : da), up: d > 0.9 && Math.abs(dn) < 0.6 });
  }
  assert.ok(g.count >= 4, `siguiéndola solo encontró ${g.count}: ${[...vistas]}`);
});
let memo = {};
function campoDe(g, p) {
  const k = `${Math.floor(p.x)},${Math.floor(p.y)}`;
  if (memo.k !== k || memo.g !== g) memo = { k, g, D: campo(g, p) };
  return memo.D;
}
