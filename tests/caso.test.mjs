// Pruebas del expediente del caso Pipu (lógica pura):  node --test tests/caso.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import {
  caesar, normalizeAnswer, EVIDENCE_IDS, LAB_IDS, LAB, CaseFile, DOOR, doorSolutions,
  THEORY, OBJECTIONS, WHERE, TIMELINE, WITNESSES, PRINTS, TESTIMONY_IDS, FACT_IDS, NOTES,
} from '../src/case/caso.js';

const T = CONFIG.texts.pipu;

/** Recoge todo lo que devuelve la API para revisar que no salga '???'. */
function collector() {
  const seen = [];
  const walk = (v) => {
    if (typeof v === 'string') seen.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') Object.values(v).forEach(walk);
  };
  return { seen, walk };
}

function newCase() {
  const events = [];
  const c = new CaseFile(T, (name, data) => events.push([name, data]));
  return { c, events, ev: (n) => events.filter((e) => e[0] === n) };
}

const MAP_EVIDENCE = ['pelos', 'huellas', 'babas', 'envoltorio', 'recibo', 'reloj', 'relleno', 'migas'];

/** Partida completa solo con la API. Devuelve el caso y todo lo visto. */
function playAll({ log } = {}) {
  const { c, events, ev } = newCase();
  const w = log || collector().walk;
  // ACTO I-II: evidencias del mapa, pedazos de foto, notas
  for (const id of MAP_EVIDENCE) w(c.find(id));
  for (let p = 0; p < 4; p++) w(c.find('foto', p));
  w(c.noteFound(0)); w(c.notePuzzle(0)); w(c.solveNote(0, 3));
  w(c.noteFound(1)); w(c.notePuzzle(1)); w(c.solveNote(1, true));
  w(c.noteFound(2, false)); w(c.noteFound(2, true)); w(c.notePuzzle(2)); w(c.solveNote(2, 'camita'));
  // Interrogatorios
  w(c.open('carino')); w(c.testimony('carino'));
  for (let i = 0; i < 3; i++) w(c.press('carino', i));
  w(c.present('carino', 2, 'huellas'));
  w(c.open('chif')); for (let i = 0; i < 3; i++) w(c.press('chif', i));
  w(c.present('chif', 0, 't-carino'));
  w(c.open('tiana')); for (let i = 0; i < 3; i++) w(c.press('tiana', i));
  w(c.present('tiana', 2, 'foto-pedazo'));
  c.shadowRevealed = true;
  w(c.open('nico')); for (let i = 0; i < 3; i++) w(c.press('nico', i));
  w(c.present('nico', 2, 'envoltorio'));
  // Foto
  w(c.photoSolve([0, 1, 2, 3].map((piece) => ({ piece, rot: 0 }))));
  // Puerta, caja, pluma, huellas
  w(c.doorPuzzle()); w(c.solveDoor('chif'));
  w(c.openSafe('2114')); w(c.find('pluma'));
  w(c.printPuzzle('caja')); w(c.matchPrint('caja', 'pipu'));
  w(c.printPuzzle('ventana')); w(c.matchPrint('ventana', 'arya'));
  // Lab
  w(c.labList());
  for (const id of LAB_IDS) { w(c.labQuestion(id)); w(c.analyze(id, LAB[id].answer)); }
  // Línea de tiempo
  w(c.timelineCards());
  w(c.submitTimeline([...TIMELINE]));
  // Teoría
  w(c.theorySlots());
  for (const [charge, slots] of Object.entries(THEORY)) for (const [slot, def] of Object.entries(slots)) c.setTheory(charge, slot, def.ok[0]);
  w(c.checkTheory());
  // Juicio
  w(c.startTrial());
  for (let i = 0; i < OBJECTIONS.length; i++) { w(c.trialStep()); w(c.answerTrial(OBJECTIONS[i][0])); }
  w(c.trialStep());
  w(c.answerTrial(WHERE.answer));
  w(c.trialStep()); w(c.answerTrial(null));
  w(c.cards()); w(c.progress()); w(c.sentence());
  for (const who of Object.keys(WITNESSES)) { w(c.testimony(who)); w(c.open(who)); }
  return { c, events, ev };
}

test('César: ida y vuelta, Ñ y tildes intactas', () => {
  assert.equal(caesar('ABC xyz', 3), 'DEF abc');
  assert.equal(caesar('PIÑA', 3), 'SLÑD');
  const s = 'NO SIGAS BUSCANDO DETECTIVE';
  for (const k of [1, 3, 13, 25, -4, 29]) assert.equal(caesar(caesar(s, k), -k), s);
  assert.equal(caesar(T.notes[0].plain, 3), T.notes[0].cipher, 'la nota 0 está cifrada con desplazamiento 3');
  assert.equal([...T.notes[1].plain].reverse().join(''), T.notes[1].cipher, 'la nota 1 está al revés');
  const initials = T.notes[2].lines.map((l) => normalizeAnswer(l)[0]).join('');
  assert.equal(initials, 'CAMITA', 'el acróstico dice CAMITA');
  assert.equal(T.notes[2].lines.length, 6);
});

test('puerta: exactamente una solución (Chif), probando los 3 dueños', () => {
  const lies = Object.fromEntries(DOOR.who.map((owner) => [owner, DOOR.who.filter((w) => !DOOR.claims[w](owner)).length]));
  assert.deepEqual(lies, { chif: 1, tiana: 2, carino: 2 });
  assert.deepEqual(doorSolutions(), ['chif']);
  const { c, ev } = newCase();
  assert.equal(c.solveDoor('tiana').ok, false);
  assert.equal(c.solveDoor('carino').ok, false);
  assert.equal(c.wrong.door, 2);
  assert.equal(c.solved.door, false);
  const r = c.solveDoor('chif');
  assert.ok(r.ok && c.solved.door && c.hasCard('f-llave'));
  assert.deepEqual(r.unlocked, ['f-llave']);
  assert.equal(ev('doorOpen').length, 1);
});

test('evidencias: placas numeradas y cadena de custodia', () => {
  const { c, ev } = newCase();
  const a = c.find('pelos');
  assert.deepEqual([a.first, a.placa], [true, 1]);
  assert.equal(a.text, 'Evidencia #1 embalada y rotulada');
  assert.equal(c.find('pelos').first, false, 'no se rotula dos veces');
  assert.equal(c.find('foto', 2).placa, 2);
  assert.equal(c.find('foto', 0).placa, 3, 'cada pedazo tiene su placa');
  assert.equal(c.evidence.foto.placa, 2);
  assert.equal(c.find('recibo').placa, 4);
  assert.equal(ev('evidence').length, 4);
  assert.equal(c.find('nada').first, false);
  // custodia
  assert.equal(c.hasCustody('pelos'), false, 'requiere lab');
  assert.equal(c.custody('pelos'), 'needsLab');
  assert.equal(c.hasCustody('recibo'), true);
  assert.equal(c.hasCustody('reloj'), false, 'no encontrada');
  assert.equal(c.analyze('pelos', 'panda').ok, false);
  assert.equal(c.wrong.lab, 1);
  assert.equal(c.analyze('pelos', 'cocker').ok, true);
  assert.equal(c.hasCustody('pelos'), true);
  assert.equal(c.analyze('babas', 'canina').ok, false, 'no encontrada: no se analiza');
  assert.equal(c.wrong.lab, 1, 'y no cuenta como fallo');
  assert.deepEqual(c.labList().map((l) => l.id), ['pelos']);
  // cartas: foto armada solo con 4 pedazos
  assert.ok(c.hasCard('foto-pedazo'));
  assert.ok(!c.hasCard('foto'));
  assert.equal(c.photoSolve([]).ok, false);
});

test('foto rota: necesita los 4 pedazos y la orientación correcta', () => {
  const { c, ev } = newCase();
  for (let p = 0; p < 3; p++) c.find('foto', p);
  const good = [0, 1, 2, 3].map((piece) => ({ piece, rot: 0 }));
  assert.equal(c.photoSolve(good).ok, false, 'faltan pedazos');
  c.find('foto', 3);
  assert.equal(c.photoSolve([{ piece: 1, rot: 0 }, { piece: 0, rot: 0 }, { piece: 2, rot: 0 }, { piece: 3, rot: 0 }]).ok, false);
  assert.equal(c.photoSolve(good.map((o, i) => (i === 3 ? { ...o, rot: 1 } : o))).ok, false);
  assert.equal(c.photoSolve(good.map((o) => ({ ...o, rot: 4 }))).ok, true, 'cuatro cuartos de vuelta = derecha');
  assert.ok(c.hasCard('foto') && !c.hasCard('foto-pedazo'));
  assert.equal(ev('photoSolved').length, 1);
});

test('notas: César, espejo y acróstico con UV', () => {
  const { c, ev } = newCase();
  assert.equal(c.solveNote(0, 3).ok, false, 'sin encontrar');
  c.noteFound(0);
  const p = c.notePuzzle(0);
  assert.equal(caesar(p.cipher, -3), T.notes[0].plain);
  assert.equal(c.solveNote(0, 5).ok, false);
  assert.equal(c.solveNote(0, 29).ok, true);
  c.noteFound(1);
  assert.equal(c.solveNote(1, 'el pingüino sabía demasiado de gomitas').ok, true);
  // nota invisible
  const blank = c.noteFound(2, false);
  assert.equal(blank.readable, false);
  assert.ok(c.notePuzzle(2).blank);
  assert.equal(c.solveNote(2, 'CAMITA').ok, false, 'sin UV no se lee');
  assert.equal(c.noteFound(2, true).readable, true);
  assert.equal(c.notePuzzle(2).lines.length, 6);
  assert.equal(c.solveNote(2, 'cama').ok, false);
  const r = c.solveNote(2, ' Cámita ');
  assert.ok(r.ok);
  assert.deepEqual(r.unlocked, ['f-camita']);
  assert.equal(ev('noteSolved').length, 3);
});

test('interrogatorios: presionar, presentar mal suma fallos, romper desbloquea', () => {
  const { c, ev } = newCase();
  const lines = c.open('carino');
  assert.ok(Array.isArray(lines) && lines.length > 0);
  assert.deepEqual(lines.unlocked, ['t-carino']);
  assert.ok(c.hasCard('t-carino'));
  assert.deepEqual(c.press('carino', 1).unlocked, ['t-carino-antojo']);
  assert.equal(c.testimony('carino').statements[1].pressed, true);
  // presentar mal
  assert.equal(c.present('chif', 1, 't-carino').ok, false, 'declaración equivocada');
  assert.equal(c.present('chif', 0, 't-carino-antojo').ok, false, 'carta equivocada');
  assert.equal(c.wrong.present, 2);
  assert.equal(c.present('chif', 0, 'pelos').ok, false, 'carta que no tiene');
  assert.equal(c.wrong.present, 2, 'no tenerla no cuenta como fallo');
  // careo
  const r = c.present('chif', 0, 't-carino');
  assert.ok(r.ok);
  assert.deepEqual(r.unlocked, ['t-chif-vio', 'f-chif-notas']);
  assert.ok(r.lines.some(([who]) => who === 'carino'), 'careo con Cariñosito');
  assert.equal(c.testimony('chif').broken, true);
  assert.equal(c.present('chif', 0, 't-carino').ok, false, 'ya roto');
  assert.deepEqual(ev('broken').map((e) => e[1].who), ['chif']);
  // Tiana con un pedazo de foto
  c.find('foto', 1);
  assert.deepEqual(c.present('tiana', 2, 'foto-pedazo').unlocked, ['t-tiana-burp']);
  // Nico solo con la sombra desenmascarada
  assert.equal(c.testimony('nico').available, false);
  assert.equal(c.open('nico').unlocked.length, 0);
  assert.ok(!c.hasCard('t-nico-compra'));
  c.shadowRevealed = true;
  assert.deepEqual(c.open('nico').unlocked, ['t-nico-compra']);
});

test('caja fuerte y huellas', () => {
  const { c, ev } = newCase();
  assert.equal(c.safeCode, '2114');
  assert.equal(c.matchPrint('caja', 'pipu').ok, false, 'caja cerrada: no hay polvo');
  assert.ok(c.printPuzzle('caja').locked);
  assert.equal(c.openSafe('1047').ok, false);
  assert.equal(c.openSafe('').ok, false);
  assert.equal(c.wrong.safe, 2);
  assert.equal(c.solved.safe, false);
  assert.equal(c.openSafe(2114).ok, true);
  assert.equal(ev('safeOpen').length, 1);
  const pz = c.printPuzzle('caja');
  assert.equal(pz.options.length, 6);
  assert.equal(pz.options.find((o) => o.who === 'pipu').pattern, 'aleta');
  assert.equal(c.matchPrint('caja', 'arya').ok, false);
  assert.equal(c.wrong.prints, 1);
  const r = c.matchPrint('caja', 'pipu');
  assert.ok(r.ok && c.hasCard('huella-aleta') && c.hasCustody('huella-aleta'));
  assert.deepEqual(r.unlocked, ['huella-aleta']);
  assert.ok(c.matchPrint('ventana', 'arya').ok && c.hasCard('huella-cocker'));
  assert.equal(ev('printMatch').length, 2);
  assert.deepEqual(Object.values(PRINTS).map((p) => p.who), ['pipu', 'arya']);
  // clave configurable
  const c2 = new CaseFile({ ...T, safe: { ...T.safe, code: '0000' } });
  assert.equal(c2.openSafe('2114').ok, false);
  assert.equal(c2.openSafe('0000').ok, true);
});

test('línea de tiempo: tarjetas por fuentes y orden', () => {
  const { c } = newCase();
  assert.equal(c.timelineCards().length, 0);
  assert.equal(c.timelineReady(), false);
  assert.equal(c.submitTimeline(TIMELINE).ok, false);
  assert.equal(c.wrong.timeline, 0, 'sin tarjetas no es fallo');
  c.shadowRevealed = true;
  c.open('nico'); // t-nico-compra también da la tarjeta de las 9:14
  assert.deepEqual(c.timelineCards().map((t) => t.id), ['tl-914']);
  c.find('relleno'); c.find('reloj'); c.open('carino'); c.find('foto', 0); c.present('tiana', 2, 'foto-pedazo');
  assert.ok(c.timelineReady());
  const shown = c.timelineCards().map((t) => t.id);
  assert.notDeepEqual(shown, TIMELINE, 'se muestran revueltas');
  const r = c.submitTimeline([...TIMELINE].reverse());
  assert.equal(r.ok, false);
  assert.ok(r.bad.length > 0);
  assert.equal(c.wrong.timeline, 1);
  const ok = c.submitTimeline(TIMELINE);
  assert.ok(ok.ok);
  assert.deepEqual(ok.unlocked, ['f-sin-homicidio']);
});

test('teoría: casillas, errores en rojo y audiencia bloqueada', () => {
  const { c } = newCase();
  const slots = c.theorySlots();
  assert.deepEqual(slots.filter((s) => s.charge === 'a').map((s) => s.slot), ['hecho', 'culpable', 'movil', 'medio', 'oportunidad']);
  assert.deepEqual(slots.filter((s) => s.charge === 'b').map((s) => s.slot), ['culpable', 'movil', 'medio', 'prueba']);
  assert.ok(slots.find((s) => s.slot === 'hecho').options.some((o) => o.id === 'homicidio'));
  assert.equal(c.canRequestTrial, false);
  assert.equal(c.startTrial(), null);
  c.setTheory('a', 'hecho', 'homicidio');
  c.setTheory('a', 'movil', 'relleno'); // correcta pero sin la carta
  assert.equal(c.setTheory('z', 'q', 'x'), false);
  const r = c.checkTheory();
  assert.equal(r.ok, false);
  assert.ok(r.bad.includes('a.hecho') && r.bad.includes('a.movil') && r.bad.includes('b.prueba'));
  assert.equal(c.wrong.theory, 1);
});

test('partida completa de principio a fin solo con la API', () => {
  const { seen, walk } = collector();
  const { c, ev } = playAll({ log: walk });
  assert.ok(c.solved.door && c.solved.safe && c.solved.timeline && c.solved.theory && c.solved.trial);
  assert.ok(c.solved.prints.caja && c.solved.prints.ventana && c.photo.solved);
  assert.ok(c.notes.every((n) => n.solved));
  assert.ok(Object.keys(WITNESSES).every((w) => c.testimony(w).broken));
  assert.equal(c.wrongTotal, 0, 'partida perfecta');
  const pr = c.progress();
  assert.equal(pr.found, EVIDENCE_IDS.length);
  assert.equal(pr.analyzed, pr.labTotal);
  assert.equal(pr.cards, EVIDENCE_IDS.length + TESTIMONY_IDS.length + FACT_IDS.length);
  for (const n of ['theorySolved', 'trialWon', 'timelineSolved', 'photoSolved', 'doorOpen', 'safeOpen']) assert.equal(ev(n).length, 1, n);
  assert.equal(ev('analyzed').length, LAB_IDS.length);
  // placas únicas
  const placas = [...EVIDENCE_IDS.filter((id) => id !== 'foto').map((id) => c.evidence[id].placa), ...c.photo.placas];
  assert.equal(new Set(placas).size, placas.length);
  assert.ok(placas.every((n) => Number.isInteger(n) && n > 0));
  // textos: nada falta
  assert.deepEqual([...c.missingTexts], [], 'textos que faltan en config');
  assert.ok(!seen.some((s) => s.includes('???')), 'sin ??? en la partida');
  assert.ok(!seen.some((s) => /\{\w+\}/.test(s)), 'sin {variables} sin reemplazar');
  // tras ganar, la audiencia queda en el veredicto
  assert.equal(c.trialStep().kind, 'verdict');
  assert.equal(c.startTrial().kind, 'verdict');
});

test('juicio: sin custodia es inadmisible, cartas malas suman fallos, falta prueba del lugar', () => {
  const { c } = newCase();
  // Preparar teoría válida sin analizar nada en el lab
  for (const id of MAP_EVIDENCE) c.find(id);
  for (let p = 0; p < 4; p++) c.find('foto', p);
  c.photoSolve([0, 1, 2, 3].map((piece) => ({ piece, rot: 0 })));
  c.open('carino'); c.press('carino', 1);
  c.present('chif', 0, 't-carino');
  c.present('tiana', 2, 'foto');
  c.shadowRevealed = true;
  c.open('nico'); c.present('nico', 2, 'envoltorio');
  c.openSafe('2114'); c.find('pluma'); c.matchPrint('caja', 'pipu');
  c.submitTimeline(TIMELINE);
  for (const [charge, slots] of Object.entries(THEORY)) for (const [slot, def] of Object.entries(slots)) c.setTheory(charge, slot, def.ok[0]);
  assert.ok(c.checkTheory().ok);
  assert.ok(c.canRequestTrial);
  const start = c.startTrial();
  assert.equal(start.kind, 'objection');
  assert.equal(start.total, OBJECTIONS.length + 2);
  assert.ok(start.intro.length > 0);
  assert.equal(c.answerTrial('f-sin-homicidio').ok, true);
  // Objeción 2: pelos sin analizar → inadmisible
  const bad = c.answerTrial('pelos');
  assert.equal(bad.ok, false);
  assert.equal(bad.custody, false);
  assert.equal(c.wrong.trial, 1);
  assert.equal(c.trialStep().i, 1, 'no avanza');
  // Carta con custodia pero equivocada
  const wrongCard = c.answerTrial('reloj');
  assert.equal(wrongCard.ok, false);
  assert.equal(wrongCard.custody, true);
  assert.equal(c.wrong.trial, 2);
  // Carta que no tiene
  assert.equal(c.answerTrial('huella-cocker').ok, false);
  assert.equal(c.wrong.trial, 2);
  // Analizar y volver a intentar
  c.analyze('pelos', 'cocker');
  assert.ok(c.answerTrial('pelos').ok);
  assert.ok(c.answerTrial('t-chif-vio').ok);
  assert.equal(c.answerTrial('relleno').custody, false, 'relleno sin analizar');
  c.analyze('relleno', 'almohada');
  assert.ok(c.answerTrial('relleno').ok);
  assert.equal(c.answerTrial('pluma').custody, false, 'pluma sin analizar');
  assert.ok(c.answerTrial('huella-aleta').ok, 'la huella no necesita lab');
  assert.equal(c.trialStep().kind, 'where');
  assert.equal(c.answerTrial('cocina').ok, false);
  assert.equal(c.wrong.trial, 5);
  // Lugar correcto pero sin f-camita ni migas... aquí sí tiene migas (MAP_EVIDENCE)
  const won = c.answerTrial('camita');
  assert.ok(won.ok && won.done && c.solved.trial);
});

test('juicio: la camita necesita respaldo (f-camita o migas)', () => {
  const { c } = newCase();
  // Atajo: forzar el estado mínimo para llegar a la pregunta final
  c.solved.theory = true;
  c.shadowRevealed = true;
  c.startTrial();
  c.trial.i = OBJECTIONS.length;
  const r = c.answerTrial('camita');
  assert.equal(r.ok, false);
  assert.equal(c.solved.trial, false);
  c.noteFound(2, true);
  c.solveNote(2, 'CAMITA');
  assert.ok(c.answerTrial('camita').done);
});

test('cada carta requerida por tablero y juicio es obtenible', () => {
  const { c } = playAll();
  const required = new Set([
    ...Object.values(THEORY).flatMap((slots) => Object.values(slots).filter((d) => d.kind === 'card').flatMap((d) => d.ok)),
    ...OBJECTIONS.flat(),
    ...WHERE.proof,
  ]);
  for (const id of required) {
    assert.ok(c.hasCard(id), `${id} se puede conseguir`);
    assert.ok(c.hasCustody(id), `${id} puede tener cadena de custodia`);
  }
  // y cada carta de la API tiene nombre y texto reales
  for (const card of c.cards()) {
    assert.ok(card.name && card.name !== '???', card.id);
    assert.ok(card.text && card.text !== '???', card.id);
    assert.ok(['evidence', 'testimony', 'fact'].includes(card.type));
    assert.ok(card.icon && card.icon.sprite && card.icon.key);
  }
  // fuentes de desbloqueo de los testigos existen
  for (const w of Object.values(WITNESSES)) assert.ok(w.breakAt < w.statements && w.accepts.length);
  assert.equal(NOTES[2].answer, 'CAMITA');
});

test('textos de config: cada estructura que pide la lógica existe', () => {
  for (const who of Object.keys(WITNESSES)) {
    const wt = T.witnesses[who];
    assert.equal(wt.statements.length, WITNESSES[who].statements, who);
    for (const s of wt.statements) assert.ok(s.text.length <= 110 && s.press.length, `${who}: ${s.text}`);
  }
  for (const id of LAB_IDS) for (const o of LAB[id].options) assert.ok(T.lab.items[id].options[o], `${id}.${o}`);
  for (const id of EVIDENCE_IDS) assert.ok(T.clues[id] || id === 'foto', id);
  assert.equal(T.trial.objections.length, OBJECTIONS.length);
  assert.equal(T.acts.length, 4);
  // Diálogos cortos (caben en globos)
  const long = [];
  const scan = (v, path) => {
    if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && typeof v[1] === 'string' && v[0] in T.names) {
      if (v[1].length > 110) long.push(`${path}: ${v[1]}`);
    } else if (Array.isArray(v)) v.forEach((x, i) => scan(x, `${path}.${i}`));
    else if (v && typeof v === 'object') for (const k in v) scan(v[k], `${path}.${k}`);
  };
  scan(T, 'pipu');
  assert.deepEqual(long, []);
});

test('robusto si faltan textos: devuelve ??? sin lanzar', () => {
  const c = new CaseFile(undefined);
  assert.equal(c.find('pelos').text, '???');
  assert.equal(c.labQuestion('pelos').look, '???');
  assert.deepEqual(c.open('carino')[0], ['her', '???']);
  assert.equal(c.safeCode, '2114');
  assert.equal(c.openSafe('2114').ok, true);
  c.noteFound(0);
  assert.equal(typeof c.notePuzzle(0).cipher, 'string');
  assert.ok(c.missingTexts.size > 0);
  assert.ok(Array.isArray(c.cards()));
});
