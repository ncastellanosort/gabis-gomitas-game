// Pruebas de lógica sin navegador:  node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TILE } from '../src/level.js';
import { createGomitasLevel } from '../src/levels/gomitas.js';
import { createPipuLevel } from '../src/levels/pipu.js';
import { createTiempoLevel } from '../src/levels/tiempo.js';
import { Player } from '../src/player.js';
import { Game, STEP, THOUGHT_HOLD, THOUGHT_OFF } from '../src/game.js';
import { LAB_IDS, LAB, TIMELINE, THEORY, OBJECTIONS, WHERE } from '../src/case/caso.js';
import { solveRoute, solveTargets, search, snap, touches } from './solver.mjs';

const level = createGomitasLevel();
const pipu = createPipuLevel();
const tiempo = createTiempoLevel();
const NONE = { left: false, right: false, jump: false };
const run = (game, input, seconds) => { for (let i = 0; i < seconds / STEP; i++) game.step(STEP, input); };

test('movimiento, gravedad y colisiones', () => {
  const p = new Player(level, CONFIG.physics);
  const x0 = p.x;
  for (let i = 0; i < 120; i++) p.update(STEP, { right: true });
  assert.ok(p.x > x0 + 60, 'avanza a la derecha');
  assert.equal(p.y, level.start.y, 'sigue sobre el suelo');
  for (let i = 0; i < 240; i++) p.update(STEP, { left: true });
  assert.ok(p.x < x0, 'avanza a la izquierda');
  for (let i = 0; i < 600; i++) p.update(STEP, { left: true });
  assert.ok(p.x >= 5, 'no atraviesa el borde del nivel');

  // Salto: sube, baja y aterriza en el mismo suelo.
  let top = p.y;
  p.update(STEP, { jump: true });
  for (let i = 0; i < 200; i++) { p.update(STEP, { jump: true }); top = Math.min(top, p.y); }
  assert.ok(level.start.y - top > 45, `salto alto (${level.start.y - top}px)`);
  assert.equal(p.y, level.start.y);
  assert.ok(p.onGround);
  // Mantener pulsado no produce saltos infinitos.
  for (let i = 0; i < 200; i++) p.update(STEP, { jump: true });
  assert.equal(p.y, level.start.y, 'sin saltos repetidos al mantener');

  // Salto corto al soltar pronto.
  let top2 = p.y;
  p.update(STEP, NONE);
  p.update(STEP, { jump: true });
  for (let i = 0; i < 200; i++) { p.update(STEP, NONE); top2 = Math.min(top2, p.y); }
  assert.ok(level.start.y - top2 < level.start.y - top - 15, 'el salto corto es más bajo');

  // Pared: la colina de la zona 3 (2 casillas de alto) no se atraviesa caminando.
  p.reset(86 * TILE, 12 * TILE);
  for (let i = 0; i < 400; i++) p.update(STEP, { right: true });
  assert.ok(p.x <= 88 * TILE - 5 + 0.01, 'la pared detiene');
});

let route;
test('el nivel se puede completar (todas las gomitas y la meta)', () => {
  route = solveRoute(level, CONFIG.physics);
  assert.ok(route.ok, `tramo imposible: ${route.failed}`);
  console.log('   ruta:', route.legs.map((l) => `${l.name} ${(l.inputs.length * STEP).toFixed(1)}s`).join(' · '));
});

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

test('partida completa: gomitas, emociones, victoria y reinicio', () => {
  const events = [];
  const game = new Game(CONFIG, level, (name, data) => events.push({ name, data }));
  game.start();
  const moods = [game.mood];
  let wonEarly = false;
  for (const input of route.inputs) {
    game.step(STEP, input);
    if (game.mood !== moods[moods.length - 1]) moods.push(game.mood);
    if (game.count < game.total && game.state !== 'playing') wonEarly = true;
  }
  assert.equal(game.count, 5, 'recoge las 5 gomitas');
  assert.deepEqual(moods, [0, 1, 2, 3, 4, 5], 'la emoción cambia con cada gomita');
  assert.equal(events.filter((e) => e.name === 'gomita').length, 5, 'cada gomita cuenta una sola vez');
  assert.ok(!wonEarly, 'no hay victoria antes de tiempo');
  assert.equal(game.state, 'ending', 'la escena final empieza al llegar con todo');

  // Los controles ya no mueven a la protagonista y la escena no se repite.
  run(game, { left: true, jump: true }, 14);
  assert.equal(game.state, 'won');
  assert.equal(events.filter((e) => e.name === 'endingStart').length, 1, 'escena final una sola vez');
  assert.equal(events.filter((e) => e.name === 'bigText').length, 1);
  assert.equal(events.filter((e) => e.name === 'won').length, 1);
  assert.ok(Math.abs(game.player.x - game.npc.x) < 30, 'terminan juntos');

  // Reinicio completo.
  game.start();
  assert.equal(game.state, 'playing');
  assert.equal(game.count, 0);
  assert.equal(game.mood, 0);
  assert.equal(game.heartCount, 0);
  assert.equal(game.ending, null);
  assert.ok(game.gomitas.every((g) => !g.collected));
  assert.equal(game.player.x, level.start.x);
  assert.equal(game.npc.spot, 0);
  run(game, { right: true }, 1);
  assert.ok(game.player.x > level.start.x + 50, 'los controles responden tras reiniciar');
});

test('llegar a la meta sin todas las gomitas no da la victoria', () => {
  const events = [];
  const game = new Game(CONFIG, level, (name, data) => events.push({ name, data }));
  game.start();
  game.player.reset(level.goalX - 30, 12 * TILE);
  run(game, { right: true }, 3);
  assert.equal(game.state, 'playing');
  assert.equal(game.ending, null);
  assert.ok(events.some((e) => e.name === 'missing' && e.data.missing === 5), 'él avisa de que faltan gomitas');
  assert.equal(game.npc.spot, level.npcSpots.length - 1, 'él espera en la meta');
});

test('una gomita no se recoge dos veces y caer al agua no quita gomitas', () => {
  const game = new Game(CONFIG, level);
  game.start();
  const g = game.gomitas[0];
  game.player.reset(g.x, g.y + 11);
  run(game, NONE, 0.5);
  assert.equal(game.count, 1);
  game.player.reset(g.x, g.y + 11);
  run(game, NONE, 0.5);
  assert.equal(game.count, 1);
  game.collectGomita(g);
  assert.equal(game.count, 1);

  // Caída al agua: reaparece en suelo firme con sus gomitas.
  game.player.reset(44 * TILE - 8, 12 * TILE);
  run(game, NONE, 0.1);
  run(game, { right: true }, 1.2);
  assert.ok(game.respawnT > 0 || game.player.y > 12 * TILE, 'cayó al agua');
  run(game, NONE, 2);
  assert.equal(game.count, 1, 'conserva las gomitas');
  assert.ok(game.player.y <= 12 * TILE && game.player.onGround, 'reaparece sobre el suelo');
});

// ------------------------------------------------------------
// Nivel 2 · El asesinato de Pipu
// (El alcance de todo el mapa, con la puerta cerrada y abierta, está en tests/pipu-mapa.test.mjs.)
// ------------------------------------------------------------
const PT = CONFIG.texts.pipu;
const byKind = (kind, piece) => pipu.clues.find((c) => c.kind === kind && (piece == null || c.piece === piece));
const stationAt = (id) => pipu.stations.find((s) => s.id === id);
// Llegar y quedarse quieta (para poder esperar sin alterar la ruta).
const nearX = (x, r) => (p) => Math.abs(p.x - x) < r && p.onGround && Math.abs(p.vx) < 1 && !p.jumpHeld;
// Poner a la detective en un sitio y dejar correr el juego un momento.
const teleport = (game, x, y, s = 0.3) => { game.player.reset(x, y); run(game, NONE, s); };
const ofName = (events, name) => events.filter((e) => e.name === name);

// Resuelve el caso con la API del expediente (lo que en el juego hace la interfaz).
function solveCase(c) {
  c.open('carino'); c.press('carino', 1); c.present('carino', 2, 'huellas');
  c.present('chif', 0, 't-carino');
  c.present('tiana', 2, 'foto-pedazo');
  c.open('nico'); c.present('nico', 2, 'envoltorio');
  c.photoSolve([0, 1, 2, 3].map((piece) => ({ piece, rot: 0 })));
  c.matchPrint('caja', 'pipu'); c.matchPrint('ventana', 'arya');
  for (const id of LAB_IDS) c.analyze(id, LAB[id].answer);
  c.submitTimeline([...TIMELINE]);
  for (const [charge, slots] of Object.entries(THEORY)) for (const [slot, def] of Object.entries(slots)) c.setTheory(charge, slot, def.ok[0]);
  assert.ok(c.checkTheory().ok, 'teoría válida');
  c.startTrial();
  for (const ok of OBJECTIONS) c.answerTrial(ok[0]);
  return c.answerTrial(WHERE.answer);
}

let caseRoute;
test('nivel 2: el recorrido de fuera, con la pista que tapa Arya y la sombra', () => {
  const babas = byKind('babas');
  const env = byKind('envoltorio');
  const last = pipu.shadowSpots.at(-1);
  caseRoute = solveTargets(pipu, CONFIG.physics, [
    { name: 'pelos', x: byKind('pelos').x, test: touches(byKind('pelos')) },
    { name: 'huellas', x: byKind('huellas').x, test: touches(byKind('huellas')) },
    { name: 'foto 0', x: byKind('foto', 0).x, test: touches(byKind('foto', 0)) },
    { name: 'foto 1', x: byKind('foto', 1).x, test: touches(byKind('foto', 1)) },
    { name: 'acercarse a las babas', x: babas.x, test: nearX(babas.x - 40, 12) },
    { name: 'alejarse', x: babas.x - 150, test: nearX(babas.x - 150, 12) },
    { name: 'babas', x: babas.x, test: touches(babas) },
    // Se exige tocarlo desde arriba de la nube, para que la ruta pueda continuar.
    { name: 'envoltorio', x: env.x, test: (p) => touches(env)(p) && p.y <= env.ground },
    { name: 'sombra', x: last.x, test: nearX(last.x - 40, 12) },
    { name: 'recibo', x: byKind('recibo').x, test: touches(byKind('recibo')) },
    { name: 'puerta', x: stationAt('door').x, test: nearX(stationAt('door').x, 8) },
  ]);
  assert.ok(caseRoute.ok, `tramo imposible: ${caseRoute.failed}`);
});

test('nivel 2: evidencias con placa, Arya, la sombra, la puerta y el final tras el juicio', () => {
  const events = [];
  const game = new Game(CONFIG, pipu, (name, data) => events.push({ name, data }));
  game.start();
  const cf = game.case;
  assert.ok(cf, 'el nivel 2 tiene expediente');
  assert.ok(game.npc.shadow && !game.npc.hidden, 'él empieza como una sombra misteriosa');
  assert.equal(game.total, pipu.clues.length, 'cuentan las 13 entradas del mapa');
  const pluma = game.clues.find((c) => c.kind === 'pluma');
  assert.ok(pluma.hidden, 'la pluma no existe hasta abrir la caja');
  const door = pipu.door;
  assert.equal(pipu.isSolid(door.col, door.r0), true, 'la puerta empieza cerrada');

  let hiddenTaken = false;
  for (const leg of caseRoute.legs) {
    for (const input of leg.inputs) game.step(STEP, input);
    if (leg.name === 'acercarse a las babas') {
      run(game, NONE, 3); // Arya corre a sentarse encima
      const babas = game.clues.find((c) => c.kind === 'babas');
      assert.ok(babas.sat && babas.hidden, 'Arya tapa la pista');
      assert.ok(Math.abs(game.arya.x - babas.x) < 3 && game.arya.sit, 'Arya está sentada sobre la pista');
      assert.ok(!pluma.sat, 'no se va a sentar sobre la pluma de la caja');
      game.collectClue(babas);
      hiddenTaken = hiddenTaken || babas.collected;
    }
    if (leg.name === 'alejarse') assert.equal(game.clues.find((c) => c.kind === 'babas').hidden, false, 'al alejarse, Arya se levanta y la pista aparece');
    if (leg.name === 'envoltorio') assert.equal(cf.shadowRevealed, false, 'la sombra todavía no da la cara');
  }
  assert.ok(!hiddenTaken, 'la pista tapada no se puede recoger');
  assert.equal(game.state, 'playing');
  const got = game.clues.filter((c) => c.collected);
  for (const k of ['pelos', 'huellas', 'babas', 'envoltorio', 'recibo']) assert.ok(got.some((c) => c.kind === k), `recogió ${k}`);
  assert.ok(got.filter((c) => c.kind === 'foto').length >= 2, 'y los pedazos de foto del camino');
  assert.equal(ofName(events, 'clue').length, game.count);
  // Cada evidencia queda embalada con su placa (números únicos y seguidos).
  const placas = got.map((c) => c.placa);
  assert.ok(placas.every((n) => Number.isInteger(n) && n > 0));
  assert.equal(new Set(placas).size, placas.length);
  const clueEv = ofName(events, 'clue')[0].data;
  assert.equal(clueEv.text, 'Evidencia #1 embalada y rotulada');
  assert.equal(clueEv.placa, 1);
  for (const c of got) assert.ok(c.kind === 'foto' ? cf.photo.pieces[c.piece] : cf.evidence[c.kind].found, `${c.kind} en el expediente`);
  // La sombra da la cara al final del sendero.
  assert.ok(ofName(events, 'sting').length >= 1, 'la sombra aparece y huye');
  assert.ok(game.nico.spoken && cf.shadowRevealed && !game.npc.shadow, 'la sombra se desenmascara');
  // Actos: se anuncian una vez cada uno al cruzar su zona.
  assert.deepEqual(ofName(events, 'act').map((e) => e.data.act), [1, 2]);

  // Junto a la puerta: EXAMINAR abre el acertijo.
  assert.equal(game.nearStation, 'door');
  assert.equal(game.examine(), true);
  assert.deepEqual(ofName(events, 'station').at(-1).data, { id: 'door', type: 'door', surface: undefined });
  run(game, { right: true }, 2);
  assert.ok(game.player.x < door.col * TILE, 'con la puerta cerrada no se entra');
  assert.equal(cf.solveDoor('tiana').ok, false, 'una metida de pata en el acertijo');
  assert.equal(pipu.isSolid(door.col, door.r0), true);
  assert.equal(cf.solveDoor('chif').ok, true);
  assert.equal(pipu.isSolid(door.col, door.r0), false, 'resuelto el acertijo, la puerta se abre');
  assert.ok(ofName(events, 'case:doorOpen').length === 1, 'el expediente avisa al juego');
  run(game, { right: true }, 1.5);
  assert.ok(game.player.x > (door.col + 1) * TILE, 'ya se entra a la casa');
  assert.deepEqual(ofName(events, 'act').map((e) => e.data.act), [1, 2, 3]);

  // Estaciones de la casa
  for (const st of pipu.stations) {
    teleport(game, st.x + 6, st.y);
    assert.equal(game.nearStation, st.id, `cerca de ${st.id}`);
    game.examine();
    assert.deepEqual(ofName(events, 'station').at(-1).data, { id: st.id, type: st.type, surface: st.surface });
  }
  teleport(game, stationAt('lab').x + 60, stationAt('lab').y);
  assert.equal(game.nearStation, null);
  assert.equal(game.examine(), false, 'lejos de todo, examinar no hace nada');

  // Caja fuerte: la pluma aparece al abrirla.
  teleport(game, pluma.x, pluma.ground);
  assert.equal(pluma.collected, false, 'con la caja cerrada no se recoge');
  assert.equal(cf.openSafe('2114').ok, true);
  assert.equal(pluma.hidden, false, 'abierta, la pluma aparece');
  teleport(game, pluma.x - 40, pluma.ground);
  teleport(game, pluma.x, pluma.ground);
  assert.ok(pluma.collected && cf.evidence.pluma.found, 'y se recoge');

  // Lo demás de la casa y el patio
  for (const c of game.clues.filter((x) => !x.collected && !x.uv && x.x > door.x)) teleport(game, c.x, c.ground);
  // Las migas solo se ven con la linterna UV.
  const migas = game.clues.find((c) => c.kind === 'migas');
  teleport(game, migas.x, migas.ground);
  assert.equal(migas.collected, false, 'sin UV no se recogen');
  assert.equal(game.bubbles.her?.text, PT.uv.need, 'ella nota que ahí hay algo');
  assert.equal(game.toggleUv(), true);
  assert.deepEqual(ofName(events, 'uv').at(-1).data, { on: true });
  run(game, NONE, 0.2);
  assert.ok(migas.collected, 'con UV sí');
  game.toggleUv();
  assert.equal(game.uv, false);
  assert.deepEqual(ofName(events, 'act').map((e) => e.data.act), [1, 2, 3, 4]);

  // Lo que quedó fuera (las cuatro partes de la foto, etc.)
  for (const c of game.clues.filter((x) => !x.collected)) teleport(game, c.x, c.ground);
  assert.equal(game.count, game.total, 'todas las evidencias del mapa');

  // Sin juicio no hay final.
  assert.equal(game.canAccuse, false);
  game.startCaseEnding();
  assert.equal(game.state, 'playing', 'sin juicio ganado no hay final');
  assert.equal(cf.solveNote(2, 'CAMITA').ok, false, 'la nota 2 sin UV no se puede resolver');
  const won = solveCase(cf);
  assert.ok(won.done && cf.solved.trial, 'juicio ganado');
  assert.ok(game.canAccuse);
  game.startCaseEnding();
  game.startCaseEnding();
  assert.equal(game.state, 'ending');
  assert.equal(game.uv, false);
  run(game, { left: true, jump: true }, 1);
  assert.equal(game.bubbles.her?.text, PT.endReact, 'ella reacciona primero');
  run(game, { left: true, jump: true }, 8);
  assert.equal(game.pipu.state, 'sleep', 'Pipu aparece dormido en la camita');
  run(game, NONE, 16);
  assert.equal(game.state, 'won');
  assert.equal(game.pipu.state, 'awake', 'Pipu está vivo');
  assert.equal(game.npc.hidden, false, 'él llega preguntando por sus gomitas');
  assert.equal(ofName(events, 'endingStart').length, 1, 'final una sola vez');
  assert.equal(ofName(events, 'won').length, 1);
  assert.equal(ofName(events, 'won')[0].data.wrong, cf.wrongTotal);
  assert.equal(cf.wrongTotal, 1);

  // Reiniciar deja todo como al principio.
  game.start();
  assert.notEqual(game.case, cf, 'expediente nuevo');
  assert.equal(game.case.progress().found, 0);
  assert.equal(game.count, 0);
  assert.equal(game.pipu.state, 'hidden');
  assert.equal(pipu.isSolid(door.col, door.r0), true, 'la puerta vuelve a estar cerrada');
  assert.ok(game.clues.find((c) => c.kind === 'pluma').hidden, 'la pluma vuelve a la caja');
  assert.ok(game.clues.find((c) => c.kind === 'babas').hidden);
  assert.ok(game.clues.every((c) => !c.collected && c.placa == null));
  assert.equal(game.uv, false);
  assert.ok(game.npc.shadow);
});

test('nivel 2: notas anónimas (la de tinta invisible se lee con UV)', () => {
  const events = [];
  const game = new Game(CONFIG, pipu, (name, data) => events.push({ name, data }));
  game.start();
  const [n0, , n2] = game.papers;
  teleport(game, n0.x, n0.y);
  assert.ok(n0.read && n0.readable);
  assert.equal(game.bubbles.her?.text, PT.notes[0].found);
  assert.ok(game.case.notes[0].found);
  teleport(game, n2.x, n2.y);
  assert.ok(n2.read && !n2.readable, 'sin UV queda en blanco');
  assert.equal(game.bubbles.her?.text, PT.uv.blankNote);
  assert.deepEqual(ofName(events, 'paper').at(-1).data, { note: 2, readable: false });
  run(game, NONE, 1);
  assert.equal(ofName(events, 'paper').length, 2, 'quieta encima no se repite');
  game.toggleUv();
  run(game, NONE, 0.2);
  assert.ok(n2.readable, 'con UV la tinta brilla');
  assert.equal(game.bubbles.her?.text, PT.notes[2].found);
  assert.equal(game.case.notePuzzle(2).lines.length, 6);
  assert.equal(game.case.solveNote(2, 'camita').ok, true);
  run(game, NONE, 6);
  assert.equal(game.tapAt(n2.x, n2.y - 6), true, 'tocar la nota la vuelve a mostrar');
  assert.equal(game.bubbles.her?.text, PT.notes[2].found);
});

test('nivel 2: los testigos solo hablan cuando se les toca (y abren el interrogatorio)', () => {
  const events = [];
  const game = new Game(CONFIG, pipu, (name, data) => events.push({ name, data }));
  game.start();
  const c = game.suspects.carino;
  game.player.reset(c.x - 30, c.y); // ella está al lado
  run(game, NONE, 2);
  assert.equal(game.bubbles.carino, undefined, 'estar cerca no basta');
  assert.equal(c.spoken, false);
  assert.equal(game.tapAt(c.x + 300, c.y - 150), false, 'tocar el vacío no hace nada');
  assert.equal(game.tapAt(c.x + 3, c.y - 8), true);
  assert.deepEqual(ofName(events, 'witness').at(-1).data, { who: 'carino' }, 'al tocarlo se abre el interrogatorio');
  assert.equal(c.spoken, true, 'ya no sale el globito de «tócame»');
  assert.equal(game.interrogate('nico'), false, 'la sombra no se deja interrogar');
  game.case.shadowRevealed = true;
  game.nico.spoken = true;
  assert.equal(game.interrogate('nico'), true, 'ya desenmascarado, sí');
  assert.deepEqual(ofName(events, 'witness').at(-1).data, { who: 'nico' });
  assert.equal(game.interrogate('arya'), false, 'Arya no es testigo');
  // Sin partida en curso no se interroga a nadie.
  game.state = 'ending';
  assert.equal(game.interrogate('chif'), false);
  // Los demás niveles no tienen expediente.
  assert.equal(new Game(CONFIG, level).case, null);
  assert.equal(new Game(CONFIG, level).toggleUv(), false);
});

// ------------------------------------------------------------
// Nivel 3 · Un tiempo para mí
// ------------------------------------------------------------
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

test('Arya acompaña en los tres niveles sin quedarse atrás', () => {
  for (const [lvl, inputs] of [[level, route.inputs], [pipu, caseRoute.inputs], [tiempo, calmRoute.inputs]]) {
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
});
