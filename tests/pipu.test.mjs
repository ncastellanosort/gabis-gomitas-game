// Nivel 2 · El asesinato de Pipu (el mapa completo está en pipu-mapa*.test.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { TILE } from '../src/level.js';
import { createGomitasLevel } from '../src/levels/gomitas.js';
import { createPipuLevel } from '../src/levels/pipu.js';
import { Game, STEP } from '../src/game.js';
import { LAB_IDS, LAB, TIMELINE, THEORY, OBJECTIONS, WHERE } from '../src/case/caso.js';
import { NONE, run, aryaCerca } from './comun.mjs';
import { solveTargets, touches } from './solver.mjs';

const pipu = createPipuLevel();
const level = createGomitasLevel();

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


test('Arya acompaña sin quedarse atrás', () => aryaCerca(pipu, caseRoute.inputs));
