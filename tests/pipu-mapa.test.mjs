// Mapa del nivel 2 ampliado (El asesinato de Pipu):  node --test tests/pipu-mapa.test.mjs
// Comprueba con la física real que todo se alcanza con la puerta cerrada y
// abierta, que la puerta de verdad cierra el paso y que los datos del mapa
// cumplen el contrato de .kiro/caso-pipu/DISENO.md (§4.1).
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TILE, T, GROUND } from '../src/level.js';
import { createPipuLevel, PIPU_ZONES } from '../src/levels/pipu.js';
import { createGomitasLevel } from '../src/levels/gomitas.js';
import { createTiempoLevel } from '../src/levels/tiempo.js';
import { createMenuLevel } from '../src/levels/menu.js';
import { Player } from '../src/player.js';
import { STEP } from '../src/game.js';
import { search, snap, touches } from './solver.mjs';

const P = CONFIG.physics;
const G = GROUND * TILE;
const px = (c) => c * TILE + TILE / 2;
const zoneX = (name) => [PIPU_ZONES[name][0] * TILE, (PIPU_ZONES[name][1] + 1) * TILE];
const inZone = (x, name) => { const [a, b] = zoneX(name); return x >= a && x < b; };

// ---- Objetivos para el buscador de rutas ----
const stand = (x, y, r = 10) => (p) => Math.abs(p.x - x) < r && p.onGround && Math.abs(p.y - y) < 1;
const still = (x, y, r = 12) => (p) => stand(x, y, r)(p) && Math.abs(p.vx) < 1 && !p.jumpHeld;
const clueT = (c, name = c.kind + (c.piece != null ? ` ${c.piece}` : '')) => ({ name, x: c.x, test: touches(c) });
const at = (name, x, y, r) => ({ name, x, test: stand(x, y, r) });

// Recorre los objetivos en orden desde un estado, con búsquedas acotadas por tramo.
function route(level, from, targets) {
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
const startState = (level, x, y) => { const p = new Player(level, P); p.reset(x, y); return snap(p); };
const log = (r) => console.log('   ', r.legs.map((l) => `${l.name} ${l.s.toFixed(1)}s`).join(' · '));

function build(doorOpen) {
  const L = createPipuLevel();
  L.doorGate = () => !doorOpen; // true = cerrada (sólida)
  return L;
}

const ref = createPipuLevel();
const byKind = (L, kind, piece) => L.clues.find((c) => c.kind === kind && (piece == null || c.piece === piece));
const station = (L, id) => L.stations.find((s) => s.id === id);

// Puntos del sendero con la bifurcación
const FORK = { x: px(139), y: G }; // antes de la escalerita
const WALL_TOP = { x: px(162), y: 7 * TILE }; // camino de arriba, encima de la pared del callejón

// ======================================================================
// Integridad de datos
// ======================================================================
test('pipu: datos del mapa (ids canónicos, posiciones firmes, casa)', () => {
  const L = ref;
  const firm = (x, y, what) => {
    assert.ok(x > 0 && x < L.width, `${what}: x dentro del mapa (${x})`);
    assert.ok(y > 0 && y < L.height && y % TILE === 0, `${what}: y sobre una fila (${y})`);
    const c = Math.floor(x / TILE);
    const r = y / TILE;
    assert.ok([T.SOLID, T.WOOD, T.CLOUD].includes(L.tileAt(c, r)), `${what}: suelo firme bajo (${c},${r})`);
    assert.ok(!L.isSolid(c, r - 1), `${what}: espacio libre encima (${c},${r - 1})`);
  };

  // Evidencias
  const kinds = new Set(L.clues.map((c) => c.kind));
  assert.deepEqual([...kinds].sort(), ['babas', 'envoltorio', 'foto', 'huellas', 'migas', 'pelos', 'pluma', 'recibo', 'reloj', 'relleno'].sort());
  const fotos = L.clues.filter((c) => c.kind === 'foto');
  assert.equal(fotos.length, 4);
  assert.deepEqual(fotos.map((f) => f.piece).sort(), [0, 1, 2, 3]);
  L.clues.filter((c) => c.kind !== 'foto').forEach((c) => assert.equal(c.piece, undefined, `${c.kind} sin piece`));
  assert.deepEqual(L.clues.filter((c) => c.uv).map((c) => c.kind), ['migas']);
  assert.deepEqual(L.clues.filter((c) => c.inside).map((c) => [c.kind, c.inside]), [['pluma', 'safe']]);
  assert.deepEqual(L.clues.filter((c) => c.hidden).map((c) => c.kind), ['babas']);
  assert.ok(L.clues.indexOf(byKind(L, 'babas')) < L.clues.indexOf(byKind(L, 'pluma')), 'babas antes que pluma');
  for (const c of L.clues) {
    firm(c.x, c.ground, c.kind);
    assert.equal(c.y, c.ground - 12, `${c.kind}: centro 12 px sobre el suelo`);
  }

  // Zonas de cada evidencia (§2)
  const where = { pelos: 'escena', huellas: 'colina', babas: 'estanque', envoltorio: 'estanque', recibo: 'basurero', reloj: 'cocina', pluma: 'cocina', relleno: 'lavanderia', migas: 'patio' };
  for (const [k, z] of Object.entries(where)) assert.ok(inZone(byKind(L, k).x, z), `${k} en ${z}`);
  ['colina', 'corral', 'sendero', 'cuarto'].forEach((z, i) => assert.ok(inZone(byKind(L, 'foto', i).x, z), `foto ${i} en ${z}`));

  // Babas: suelo plano y amplio y nada interactivo a menos de 110 px.
  const b = byKind(L, 'babas');
  const bc = Math.floor(b.x / TILE);
  for (let c = bc - 10; c <= bc + 7; c++) {
    assert.equal(L.tileAt(c, GROUND), T.SOLID, `suelo bajo las babas (col ${c})`);
    for (let r = GROUND - 4; r < GROUND; r++) assert.equal(L.tileAt(c, r), T.EMPTY, `despejado sobre las babas (${c},${r})`);
  }
  const others = [
    ...L.clues.filter((c) => c !== b), ...Object.values(L.suspects), ...L.papers, ...L.shadowSpots, ...L.stations,
    ...L.springs.map((s) => ({ x: s.x })),
  ];
  others.forEach((o) => assert.ok(Math.abs(o.x - b.x) >= 110, `nada a < 110 px de las babas (x=${o.x})`));

  // Sospechosos, escena, inicio, camita
  assert.deepEqual(Object.keys(L.suspects).sort(), ['carino', 'chif', 'tiana']);
  for (const [id, s] of Object.entries(L.suspects)) firm(s.x, s.y, id);
  assert.ok(inZone(L.suspects.carino.x, 'escena') && inZone(L.suspects.chif.x, 'colina') && inZone(L.suspects.tiana.x, 'corral'));
  firm(L.start.x, L.start.y, 'inicio');
  firm(L.scene.x, L.scene.y, 'escena');
  firm(L.bed.x, L.bed.y, 'camita');
  firm(L.bed.x + 46, L.bed.y, 'donde aparece él en el final');
  assert.ok(inZone(L.bed.x, 'patio') && L.bed.x > L.interiors[0].x1);

  // Estaciones
  assert.deepEqual(L.stations.map((s) => s.id), ['door', 'safe', 'print-caja', 'print-ventana', 'lab']);
  assert.deepEqual(L.stations.map((s) => s.type), ['door', 'safe', 'print', 'print', 'lab']);
  assert.equal(station(L, 'print-caja').surface, 'caja');
  assert.equal(station(L, 'print-ventana').surface, 'ventana');
  for (const s of L.stations) firm(s.x, s.y, s.id);
  for (let i = 1; i < L.stations.length; i++) assert.ok(L.stations[i].x - L.stations[i - 1].x >= 40, 'estaciones separadas');
  assert.ok(Math.abs(byKind(L, 'pluma').x - station(L, 'safe').x) < 24, 'la pluma está en la caja fuerte');
  assert.ok(inZone(station(L, 'door').x, 'basurero'));
  assert.ok(inZone(station(L, 'safe').x, 'cocina') && inZone(station(L, 'print-caja').x, 'cocina'));
  assert.ok(inZone(station(L, 'print-ventana').x, 'lavanderia') && inZone(station(L, 'lab').x, 'garaje'));

  // Puerta: columna de T.DOOR con pared sólida encima hasta arriba.
  const d = L.door;
  assert.ok(d && d.r1 - d.r0 >= 1 && d.r1 === GROUND - 1);
  assert.equal(d.x, px(d.col));
  assert.equal(d.y, G);
  for (let r = d.r0; r <= d.r1; r++) assert.equal(L.tileAt(d.col, r), T.DOOR);
  for (let r = 0; r < d.r0; r++) assert.equal(L.tileAt(d.col, r), T.SOLID, `pared sobre la puerta (fila ${r})`);
  assert.equal(L.tileAt(d.col, GROUND), T.SOLID);
  assert.ok(station(L, 'door').x < d.x && d.x - station(L, 'door').x <= 40, 'estación door justo antes de la puerta');
  // Sólo hay T.DOOR en esa columna
  let doors = 0;
  for (let i = 0; i < L.tiles.length; i++) if (L.tiles[i] === T.DOOR) doors++;
  assert.equal(doors, d.r1 - d.r0 + 1);
  // doorGate
  const L2 = createPipuLevel();
  assert.equal(L2.doorGate, null);
  assert.equal(L2.isSolid(d.col, d.r0), true, 'sin gate, la puerta es sólida');
  L2.doorGate = () => true;
  assert.equal(L2.isSolid(d.col, d.r0), true);
  L2.doorGate = () => false;
  assert.equal(L2.isSolid(d.col, d.r0), false, 'abierta, se pasa');
  assert.equal(L2.isSolid(d.col, 3), true, 'la pared de arriba sigue');
  assert.equal(L2.isOneWay(d.col, d.r0), false);

  // Casa: interiors y rooms
  assert.equal(L.interiors.length, 1);
  const H = L.interiors[0];
  assert.ok(H.x0 <= d.col * TILE && H.x1 > H.x0);
  assert.deepEqual(L.rooms.map((r) => r.name), ['cocina', 'lavanderia', 'cuarto', 'garaje']);
  L.rooms.forEach((r, i) => {
    assert.ok(r.x0 < r.x1 && r.x0 >= H.x0 && r.x1 <= H.x1, `${r.name} dentro de la casa`);
    if (i > 0) assert.equal(r.x0, L.rooms[i - 1].x1, 'cuartos seguidos sin huecos');
  });
  assert.ok(L.rooms[0].x0 >= (d.col + 1) * TILE && L.rooms.at(-1).x1 === H.x1);
  const insideHouse = (x) => x >= H.x0 && x < H.x1;
  L.decor.forEach((o) => assert.ok(!insideHouse(o.x), `sin ${o.type} dentro de la casa (x=${o.x})`));
  assert.ok(byKind(L, 'foto', 3).ground < G, 'el último pedazo está en un estante');
  const furnTypes = ['counter', 'clock', 'washer', 'bedbig', 'shelf', 'labtable', 'trash', 'window', 'fridge', 'toolrack'];
  L.furniture.forEach((f) => {
    assert.ok(furnTypes.includes(f.type), f.type);
    assert.ok(f.x > 0 && f.x < L.width && f.y > 0 && f.y <= G);
  });
  L.furniture.filter((f) => f.type !== 'trash').forEach((f) => assert.ok(insideHouse(f.x), `${f.type} dentro de la casa`));

  // Notas, sombra, lluvia, marcas UV, actos
  assert.deepEqual(L.papers.map((p) => p.note), [0, 1, 2]);
  L.papers.forEach((p) => firm(p.x, p.y, `nota ${p.note}`));
  assert.ok(inZone(L.papers[0].x, 'colina') && inZone(L.papers[1].x, 'estanque') && inZone(L.papers[2].x, 'basurero'));
  assert.ok(L.shadowSpots.length >= 5 && L.shadowSpots.length <= 6);
  L.shadowSpots.forEach((s, i) => firm(s.x, s.y, `sombra ${i}`));
  L.shadowSpots.forEach((s, i) => i && assert.ok(s.x > L.shadowSpots[i - 1].x, 'la sombra avanza'));
  const last = L.shadowSpots.at(-1);
  assert.ok(inZone(last.x, 'sendero') && last.x > L.rain.x1 - 120, 'la sombra da la cara al final del sendero');
  assert.ok(byKind(L, 'recibo').x - last.x >= 80, 'el basurero queda después');
  assert.deepEqual([L.rain.x0, L.rain.x1], zoneX('sendero'));
  assert.ok(L.uvMarks.length >= 15);
  L.uvMarks.forEach((m, i) => {
    assert.ok(['paw', 'arrow', 'drip'].includes(m.type));
    firm(m.x, m.y, `marca UV ${i}`);
    assert.ok(m.x >= L.rain.x0 && m.x < L.rain.x1, 'marcas en el sendero');
  });
  assert.ok(L.uvMarks.some((m) => m.type === 'arrow'));
  // Ninguna marca en el callejón sin salida (debajo del camino de arriba)
  L.uvMarks.filter((m) => m.x > px(145) && m.x < px(161)).forEach((m) => assert.ok(m.y < G, 'las patitas van por arriba'));
  assert.deepEqual(L.acts.map((a) => a.act), [1, 2, 3, 4]);
  L.acts.forEach((a, i) => i && assert.ok(a.x > L.acts[i - 1].x));
  assert.equal(L.acts[1].x, L.rain.x0);
  assert.equal(L.acts[3].x, H.x1);
  assert.ok(L.hearts.length >= 25 && L.springs.length >= 1);
  L.hearts.forEach((h) => assert.ok(h.x > 0 && h.x < L.width && h.y > 0));
  assert.ok(L.cols >= 250 && L.cols <= 270);
});

test('pipu: los demás niveles siguen igual', () => {
  for (const make of [createGomitasLevel, createTiempoLevel, createMenuLevel]) {
    const L = make();
    assert.ok(L.cols > 0 && L.decor.length > 0);
    assert.equal(L.door, null);
    assert.deepEqual([L.stations, L.interiors, L.uvMarks, L.acts, L.furniture], [[], [], [], [], []]);
    for (let i = 0; i < L.tiles.length; i++) assert.notEqual(L.tiles[i], T.DOOR);
    assert.equal(L.isSolid(-1, 5), true);
    assert.equal(L.isSolid(L.cols, 5), true);
  }
});

// ======================================================================
// Con la puerta cerrada: todo lo de fuera, ida y vuelta por la bifurcación
// ======================================================================
let closedEnd;
test('pipu: puerta cerrada, se alcanza todo lo de fuera', { timeout: 600000 }, () => {
  const L = build(false);
  const c = (k, p) => clueT(byKind(L, k, p));
  const b = byKind(L, 'babas');
  const s = L.suspects;
  const papers = L.papers;
  const env = byKind(L, 'envoltorio');
  const last = L.shadowSpots.at(-1);
  const r = route(L, startState(L, L.start.x, L.start.y), [
    at('cariñosito', s.carino.x, s.carino.y),
    c('pelos'),
    c('huellas'),
    at('chif', s.chif.x, s.chif.y),
    c('foto', 0),
    at('nota 0', papers[0].x, papers[0].y),
    c('foto', 1),
    at('tiana', s.tiana.x, s.tiana.y),
    // Arya se sienta encima al acercarse y se levanta al alejarse > 105 px
    { name: 'acercarse a las babas', x: b.x - 40, test: still(b.x - 40, b.ground) },
    { name: 'alejarse', x: b.x - 130, test: still(b.x - 130, b.ground) },
    clueT(b),
    at('nota 1', papers[1].x, papers[1].y),
    { name: 'envoltorio', x: env.x, test: (p) => touches(env)(p) && p.y <= env.ground },
    // Bifurcación: primero el callejón sin salida (ida y vuelta)
    c('foto', 2),
    at('volver a la bifurcación', FORK.x, FORK.y),
    // Luego el camino bueno por arriba (ida, vuelta e ida otra vez)
    at('camino de arriba', WALL_TOP.x, WALL_TOP.y),
    at('la sombra da la cara', last.x - 30, last.y),
    at('volver por arriba', WALL_TOP.x, WALL_TOP.y),
    at('volver a la bifurcación 2', FORK.x, FORK.y),
    at('otra vez por arriba', WALL_TOP.x, WALL_TOP.y),
    c('recibo'),
    at('nota 2', papers[2].x, papers[2].y),
    at('estación puerta', station(L, 'door').x, G),
  ]);
  log(r);
  assert.ok(r.ok, `tramo imposible: ${r.failed}`);
  closedEnd = r.end;
});

test('pipu: la puerta cerrada no deja pasar (ni caminando ni saltando)', { timeout: 300000 }, () => {
  const L = build(false);
  const d = L.door;
  const from = closedEnd || startState(L, station(L, 'door').x, G);
  const beyond = (p) => p.x > (d.col + 1) * TILE + 2;
  const box = { minX: d.x - 260, maxX: d.x + 200 };
  assert.equal(search(L, P, from, beyond, box), null, 'con la puerta cerrada no se llega al otro lado');
  // Control: la misma búsqueda sí lo encuentra con la puerta abierta.
  assert.ok(search(build(true), P, from, beyond, box), 'abierta, sí se pasa');
  // Empujar y saltar contra la puerta
  const p = new Player(L, P);
  p.reset(station(L, 'door').x, G);
  for (let i = 0; i < 600; i++) p.update(STEP, { right: true, jump: i % 40 < 30 });
  assert.ok(p.x <= d.col * TILE - 5 + 0.01, 'la puerta detiene');
});

test('pipu: el callejón es sin salida (solo se sale volviendo a la bifurcación)', { timeout: 120000 }, () => {
  const L = build(false);
  const f = byKind(L, 'foto', 2);
  const from = startState(L, f.x, f.ground);
  // Sin poder volver a la escalerita de la bifurcación, no se sube al camino de arriba.
  const up = (p) => p.onGround && p.y <= 8 * TILE;
  assert.equal(search(L, P, from, up, { minX: 147 * TILE, maxX: 175 * TILE }), null);
  assert.equal(search(L, P, from, (p) => p.x > 161 * TILE, { minX: 147 * TILE, maxX: 175 * TILE }), null, 'la pared cierra el callejón');
});

// ======================================================================
// Con la puerta abierta: la casa, la camita y volver hasta el inicio
// ======================================================================
test('pipu: puerta abierta, se alcanza todo (dentro y fuera) y se vuelve al inicio', { timeout: 900000 }, () => {
  const L = build(true);
  const c = (k, p) => clueT(byKind(L, k, p));
  const st = (id) => at(`estación ${id}`, station(L, id).x, G);
  const s = L.suspects;
  const papers = L.papers;
  const last = L.shadowSpots.at(-1);
  const r = route(L, startState(L, station(L, 'door').x, G), [
    c('reloj'),
    st('safe'),
    c('pluma'),
    st('print-caja'),
    st('print-ventana'),
    c('relleno'),
    c('foto', 3),
    st('lab'),
    c('migas'),
    at('camita', L.bed.x - 24, L.bed.y, 14),
    // De vuelta, pasando por todo
    st('lab'),
    c('foto', 3),
    c('relleno'),
    st('print-ventana'),
    st('print-caja'),
    st('safe'),
    c('reloj'),
    st('door'),
    at('nota 2', papers[2].x, papers[2].y),
    c('recibo'),
    at('sombra', last.x, last.y),
    at('camino de arriba', WALL_TOP.x, WALL_TOP.y),
    at('bifurcación', FORK.x, FORK.y),
    c('foto', 2),
    at('bifurcación 2', FORK.x - 32, FORK.y),
    c('envoltorio'),
    at('nota 1', papers[1].x, papers[1].y),
    c('babas'),
    at('tiana', s.tiana.x, s.tiana.y),
    c('foto', 1),
    at('nota 0', papers[0].x, papers[0].y),
    c('foto', 0),
    at('chif', s.chif.x, s.chif.y),
    c('huellas'),
    c('pelos'),
    at('cariñosito', s.carino.x, s.carino.y),
    at('inicio', L.start.x, L.start.y),
  ]);
  log(r);
  assert.ok(r.ok, `tramo imposible: ${r.failed}`);
});
