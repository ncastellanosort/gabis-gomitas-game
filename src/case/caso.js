// ============================================================
//  El asesinato de Pipu · expediente del caso (lógica pura)
//  Sin DOM ni APIs del navegador: se prueba en Node (tests/caso.test.mjs).
//  Los datos estructurales (qué desbloquea qué, respuestas) viven aquí;
//  TODOS los textos visibles salen de CONFIG.texts.pipu (parámetro `texts`).
//  Diseño compartido: .kiro/caso-pipu/DISENO.md (§4.2).
// ============================================================

const MISSING = '???';

// ---------- Utilidades ----------

/** Cifrado César sobre A-Z / a-z. La Ñ, las tildes y lo demás no se tocan. */
export function caesar(text, shift) {
  const s = ((Math.round(Number(shift) || 0) % 26) + 26) % 26;
  return String(text ?? '').replace(/[A-Za-z]/g, (ch) => {
    const base = ch <= 'Z' ? 65 : 97;
    return String.fromCharCode(((ch.charCodeAt(0) - base + s) % 26) + base);
  });
}

/** Mayúsculas, sin tildes y solo letras (para comparar respuestas escritas). */
export function normalizeAnswer(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

const mod = (n, m) => ((n % m) + m) % m;

// ---------- Datos estructurales ----------

/** Evidencias físicas + de dactiloscopia, en el orden de la libreta y del HUD. */
export const EVIDENCE_IDS = [
  'pelos', 'huellas', 'foto', 'babas', 'envoltorio', 'recibo',
  'reloj', 'relleno', 'pluma', 'migas', 'huella-aleta', 'huella-cocker',
];
/** Evidencias que necesitan dictamen del laboratorio para tener cadena de custodia. */
export const LAB_IDS = ['pelos', 'babas', 'relleno', 'envoltorio', 'pluma'];
export const PHOTO_PIECES = 4;

/** Testimonios: id → testigo (para el icono). */
export const TESTIMONY_WHO = {
  't-carino': 'carino',
  't-carino-antojo': 'carino',
  't-carino-risita': 'carino',
  't-chif-vio': 'chif',
  't-tiana-burp': 'tiana',
  't-nico-compra': 'nico',
  't-nico-pipu': 'nico',
};
export const TESTIMONY_IDS = Object.keys(TESTIMONY_WHO);
/** Hechos: id → icono. */
export const FACT_ICONS = {
  'f-chif-notas': { sprite: 'char', key: 'chif' },
  'f-llave': { sprite: 'clue', key: 'llave' },
  'f-camita': { sprite: 'char', key: 'arya' },
  'f-sin-homicidio': { sprite: 'char', key: 'pipu' },
};
export const FACT_IDS = Object.keys(FACT_ICONS);

/**
 * Interrogatorios. `statements`: número de declaraciones (los textos están en
 * texts.witnesses[who].statements[i]). `breakAt`: declaración que se rompe
 * presentando una de `accepts`. `pressUnlock`: cartas que da presionar.
 */
export const WITNESSES = {
  carino: { statements: 3, onOpen: ['t-carino'], pressUnlock: { 1: ['t-carino-antojo'] }, breakAt: 2, accepts: ['huellas'], unlocks: ['t-carino-risita'] },
  chif: { statements: 3, onOpen: [], pressUnlock: {}, breakAt: 0, accepts: ['t-carino'], unlocks: ['t-chif-vio', 'f-chif-notas'] },
  tiana: { statements: 3, onOpen: [], pressUnlock: {}, breakAt: 2, accepts: ['foto', 'foto-pedazo'], unlocks: ['t-tiana-burp'] },
  nico: { statements: 3, onOpen: ['t-nico-compra'], pressUnlock: {}, breakAt: 2, accepts: ['envoltorio'], unlocks: ['t-nico-pipu'], needsShadow: true },
};

/** Notas cifradas (las escribió Chif). */
export const NOTES = [
  { type: 'cesar', shift: 3 },
  { type: 'espejo' },
  { type: 'acrostico', uv: true, answer: 'CAMITA', unlocks: ['f-camita'] },
];

/** Acertijo de la puerta: exactamente uno miente. Cada frase es una función del dueño de la llave. */
export const DOOR = {
  who: ['chif', 'tiana', 'carino'],
  claims: {
    chif: (owner) => owner !== 'tiana',
    tiana: (owner) => owner === 'chif',
    carino: (owner) => owner === 'tiana',
  },
  liars: 1,
};
/** Dueños de la llave compatibles con «exactamente uno miente». */
export function doorSolutions() {
  return DOOR.who.filter((owner) => DOOR.who.filter((w) => !DOOR.claims[w](owner)).length === DOOR.liars);
}

/** Lab: opciones (en orden de pantalla) y la correcta. */
export const LAB = {
  pelos: { options: ['panda', 'cocker', 'oveja', 'sintetico'], answer: 'cocker' },
  babas: { options: ['humana', 'caracol', 'canina'], answer: 'canina' },
  relleno: { options: ['pipu', 'almohada', 'nube'], answer: 'almohada' },
  envoltorio: { options: ['dientes', 'garras', 'pico'], answer: 'pico' },
  pluma: { options: ['paloma', 'pinguino', 'almohada'], answer: 'pinguino' },
};

/** Dactiloscopia: fichas de los sospechosos y solución por superficie. */
export const PRINT_PATTERNS = { chif: 'garras', tiana: 'pezuna', carino: 'liso', arya: 'cocker', pipu: 'aleta', nico: 'humana' };
export const PRINTS = {
  caja: { who: 'pipu', id: 'huella-aleta', needs: 'safe' },
  ventana: { who: 'arya', id: 'huella-cocker' },
};

/** Línea de tiempo: orden correcto y de qué depende cada tarjeta. */
export const TIMELINE = ['tl-914', 'tl-1000', 'tl-1030', 'tl-1047', 'tl-1130'];
const TIMELINE_SOURCES = {
  'tl-914': ['recibo', 't-nico-compra'],
  'tl-1000': ['relleno'],
  'tl-1030': ['t-carino'],
  'tl-1047': ['reloj'],
  'tl-1130': ['t-tiana-burp'],
};
// Orden revuelto (fijo) en que se muestran las tarjetas.
const TIMELINE_SHUFFLE = ['tl-1047', 'tl-914', 'tl-1130', 'tl-1000', 'tl-1030'];

export const SUSPECT_IDS = ['arya', 'chif', 'tiana', 'carino', 'nico', 'pipu'];
export const HECHOS = ['homicidio', 'rapto', 'solo'];

/** Tablero: cargo → casilla → { kind, ok (valores aceptados), options? }. */
export const THEORY = {
  a: {
    hecho: { kind: 'option', options: HECHOS, ok: ['rapto'] },
    culpable: { kind: 'option', options: SUSPECT_IDS, ok: ['arya'] },
    movil: { kind: 'card', ok: ['relleno'] },
    medio: { kind: 'card', ok: ['t-chif-vio', 'babas', 'foto'] },
    oportunidad: { kind: 'card', ok: ['reloj'] },
  },
  b: {
    culpable: { kind: 'option', options: SUSPECT_IDS, ok: ['pipu'] },
    movil: { kind: 'card', ok: ['t-carino-antojo'] },
    medio: { kind: 'card', ok: ['t-nico-pipu'] },
    prueba: { kind: 'card', ok: ['huella-aleta', 'pluma', 'migas'] },
  },
};

/** Juicio: cartas que tumban cada objeción (con cadena de custodia). */
export const OBJECTIONS = [
  ['f-sin-homicidio'],
  ['pelos'],
  ['t-chif-vio', 'huella-cocker', 'foto'],
  ['relleno'],
  ['huella-aleta', 'pluma'],
];
/** Pregunta final del juicio. `proof`: hay que tener al menos una para que la jueza lo acepte. */
export const WHERE = { options: ['camita', 'estanque', 'cocina', 'cuarto'], answer: 'camita', proof: ['f-camita', 'migas'] };

const WRONG_KEYS = ['lab', 'present', 'prints', 'door', 'safe', 'trial', 'timeline', 'theory'];

// ============================================================

export class CaseFile {
  constructor(texts, emit = () => {}) {
    this.texts = texts && typeof texts === 'object' ? texts : {};
    this.emit = typeof emit === 'function' ? emit : () => {};
    /** Rutas de texto que se pidieron y no existen (para las pruebas). */
    this.missingTexts = new Set();
    this.reset();
  }

  reset() {
    this.evidence = Object.fromEntries(EVIDENCE_IDS.map((id) => [id, { found: false, placa: null, analyzed: false, needsLab: LAB_IDS.includes(id) }]));
    this.photo = { pieces: Array(PHOTO_PIECES).fill(false), placas: Array(PHOTO_PIECES).fill(null), solved: false };
    this.notes = NOTES.map((n) => ({ found: false, solved: false, type: n.type, revealed: !n.uv }));
    this.solved = { door: false, safe: false, timeline: false, theory: false, trial: false, prints: { caja: false, ventana: false } };
    this.shadowRevealed = false;
    this.wrong = Object.fromEntries(WRONG_KEYS.map((k) => [k, 0]));
    this.nextPlaca = 1;
    this.unlocked = new Set();
    this.witness = Object.fromEntries(Object.entries(WITNESSES).map(([who, w]) => [who, { opened: false, broken: false, pressed: Array(w.statements).fill(false) }]));
    this.theory = Object.fromEntries(Object.entries(THEORY).map(([c, slots]) => [c, Object.fromEntries(Object.keys(slots).map((s) => [s, null]))]));
    this.trial = { started: false, i: 0 };
  }

  get wrongTotal() {
    return Object.values(this.wrong).reduce((a, b) => a + b, 0);
  }

  // ---------- Textos (con respaldo '???') ----------

  _get(path) {
    let v = this.texts;
    for (const k of path.split('.')) {
      if (v == null || typeof v !== 'object') return undefined;
      v = v[k];
    }
    return v;
  }

  /** Texto por ruta ("lab.items.pelos.look"), con {n} → vars.n. */
  tx(path, vars) {
    let v = this._get(path);
    if (typeof v !== 'string') {
      this.missingTexts.add(path);
      v = MISSING;
    }
    if (vars) v = v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return v;
  }

  /** Guion: lista de [quién, texto]. */
  lines(path) {
    const v = this._get(path);
    const ok = Array.isArray(v) && v.length && v.every((l) => Array.isArray(l) && typeof l[0] === 'string' && typeof l[1] === 'string');
    if (!ok) {
      this.missingTexts.add(path);
      return [['her', MISSING]];
    }
    return v.map((l) => [l[0], l[1]]);
  }

  _wrong(kind) {
    this.wrong[kind] = (this.wrong[kind] || 0) + 1;
    this.emit('caseWrong', { kind, total: this.wrongTotal });
  }

  _unlock(ids) {
    const fresh = ids.filter((id) => !this.unlocked.has(id));
    fresh.forEach((id) => this.unlocked.add(id));
    if (fresh.length) this.emit('unlock', { ids: fresh });
    return fresh;
  }

  _bag(id) {
    const e = this.evidence[id];
    e.found = true;
    if (e.placa == null) e.placa = this.nextPlaca++;
    this.emit('evidence', { id, placa: e.placa });
    return e.placa;
  }

  // ---------- Evidencias ----------

  /** Encontrar una evidencia del mapa. Foto: `piece` 0..3. → { first, placa, text, say } */
  find(id, piece = 0) {
    if (!(id in this.evidence)) return { first: false, placa: null, text: '', say: '' };
    if (id === 'foto') {
      const p = Math.max(0, Math.min(PHOTO_PIECES - 1, Math.floor(Number(piece) || 0)));
      if (this.photo.pieces[p]) return { first: false, placa: this.photo.placas[p], text: this.tx('custody.already'), say: '' };
      this.photo.pieces[p] = true;
      const placa = this.nextPlaca++;
      this.photo.placas[p] = placa;
      const e = this.evidence.foto;
      e.found = true;
      if (e.placa == null) e.placa = placa;
      this.emit('evidence', { id, placa, piece: p });
      return { first: true, placa, piece: p, text: this.tx('custody.bagged', { n: placa }), say: this.tx(`photo.pieces.${p}`) };
    }
    const e = this.evidence[id];
    if (e.found) return { first: false, placa: e.placa, text: this.tx('custody.already'), say: '' };
    const placa = this._bag(id);
    return { first: true, placa, text: this.tx('custody.bagged', { n: placa }), say: this.tx(`clues.${id}.say`) };
  }

  labList() {
    return LAB_IDS.filter((id) => this.evidence[id].found).map((id) => ({ id, name: this.tx(`clues.${id}.name`), analyzed: this.evidence[id].analyzed }));
  }

  labQuestion(id) {
    const lab = LAB[id];
    if (!lab) return null;
    return {
      id,
      name: this.tx(`clues.${id}.name`),
      look: this.tx(`lab.items.${id}.look`),
      question: this.tx(`lab.items.${id}.question`),
      options: lab.options.map((o) => ({ id: o, text: this.tx(`lab.items.${id}.options.${o}`) })),
      analyzed: this.evidence[id].analyzed,
    };
  }

  /** → { ok, text } */
  analyze(id, optionId) {
    const lab = LAB[id];
    const e = this.evidence[id];
    if (!lab || !e?.found) return { ok: false, text: this.tx('lab.notAvailable') };
    if (e.analyzed) return { ok: true, text: this.tx(`lab.items.${id}.result`) };
    if (optionId !== lab.answer) {
      this._wrong('lab');
      return { ok: false, text: this.tx(`lab.items.${id}.wrong`) };
    }
    e.analyzed = true;
    this.emit('analyzed', { id });
    return { ok: true, text: this.tx(`lab.items.${id}.ok`) };
  }

  /** Estado de custodia de una evidencia: 'missing' | 'needsLab' | 'bagged' | 'analyzed'. */
  custody(id) {
    const e = this.evidence[id === 'foto-pedazo' ? 'foto' : id];
    if (!e?.found) return 'missing';
    if (e.needsLab) return e.analyzed ? 'analyzed' : 'needsLab';
    return 'bagged';
  }

  /** Carta válida para el juicio: la tiene y, si es evidencia de lab, está analizada. */
  hasCustody(cardId) {
    if (!this.hasCard(cardId)) return false;
    const e = this.evidence[cardId];
    return !e || !e.needsLab || e.analyzed;
  }

  // ---------- Cartas ----------

  hasCard(id) {
    if (id === 'foto') return this.photo.solved;
    if (id === 'foto-pedazo') return !this.photo.solved && this.photo.pieces.some(Boolean);
    if (id in this.evidence) return this.evidence[id].found;
    return this.unlocked.has(id);
  }

  _card(id) {
    if (id === 'foto') {
      return { id, type: 'evidence', name: this.tx('photo.card.name'), text: this.tx('photo.card.text'), icon: { sprite: 'clue', key: 'foto' }, placa: this.evidence.foto.placa, custody: 'bagged' };
    }
    if (id === 'foto-pedazo') {
      const n = this.photo.pieces.filter(Boolean).length;
      return { id, type: 'evidence', name: this.tx('clues.foto-pedazo.name', { n }), text: this.tx('clues.foto-pedazo.note'), icon: { sprite: 'clue', key: 'foto' }, placa: this.evidence.foto.placa, custody: 'bagged' };
    }
    if (id in this.evidence) {
      const e = this.evidence[id];
      const text = e.analyzed ? this.tx(`lab.items.${id}.result`) : this.tx(`clues.${id}.note`);
      return { id, type: 'evidence', name: this.tx(`clues.${id}.name`), text, icon: { sprite: 'clue', key: id }, placa: e.placa, custody: this.custody(id) };
    }
    if (id in TESTIMONY_WHO) {
      return { id, type: 'testimony', name: this.tx(`testimonies.${id}.name`), text: this.tx(`testimonies.${id}.text`), icon: { sprite: 'char', key: TESTIMONY_WHO[id] } };
    }
    return { id, type: 'fact', name: this.tx(`facts.${id}.name`), text: this.tx(`facts.${id}.text`), icon: FACT_ICONS[id] || { sprite: 'clue', key: id } };
  }

  /** → [{ id, type, name, text, icon, placa?, custody? }] */
  cards() {
    const ids = [];
    for (const id of EVIDENCE_IDS) {
      if (id === 'foto') {
        if (this.hasCard('foto')) ids.push('foto');
        else if (this.hasCard('foto-pedazo')) ids.push('foto-pedazo');
      } else if (this.hasCard(id)) ids.push(id);
    }
    for (const id of TESTIMONY_IDS) if (this.hasCard(id)) ids.push(id);
    for (const id of FACT_IDS) if (this.hasCard(id)) ids.push(id);
    return ids.map((id) => this._card(id));
  }

  // ---------- Interrogatorio ----------

  _available(who) {
    return !!WITNESSES[who] && (!WITNESSES[who].needsShadow || this.shadowRevealed);
  }

  /** → { name, kind, statements:[{text, pressed}], broken, available } */
  testimony(who) {
    const w = WITNESSES[who];
    if (!w) return null;
    const st = this.witness[who];
    return {
      who,
      name: this.tx(`suspects.${who}.name`),
      kind: this.tx(`suspects.${who}.kind`),
      statements: st.pressed.map((pressed, i) => ({ text: this.tx(`witnesses.${who}.statements.${i}.text`), pressed })),
      broken: st.broken,
      breakAt: st.broken ? w.breakAt : null,
      available: this._available(who),
      opened: st.opened,
    };
  }

  /** Abrir el interrogatorio. → lines (array de [quién, texto]); `lines.unlocked` = cartas nuevas. */
  open(who) {
    const w = WITNESSES[who];
    if (!w) return Object.assign([], { unlocked: [] });
    if (!this._available(who)) return Object.assign([['her', this.tx('interro.locked')]], { unlocked: [] });
    const st = this.witness[who];
    const first = !st.opened;
    st.opened = true;
    const unlocked = first ? this._unlock(w.onOpen) : [];
    const lines = first ? this.lines(`witnesses.${who}.open`) : this.lines(`witnesses.${who}.again`);
    return Object.assign(lines, { unlocked });
  }

  /** → { lines, unlocked } */
  press(who, i) {
    const w = WITNESSES[who];
    if (!w || !this._available(who) || !(i >= 0 && i < w.statements)) return { lines: [], unlocked: [] };
    this.witness[who].pressed[i] = true;
    const unlocked = this._unlock(w.pressUnlock[i] || []);
    return { lines: this.lines(`witnesses.${who}.statements.${i}.press`), unlocked };
  }

  /** → { ok, lines, unlocked } */
  present(who, i, cardId) {
    const w = WITNESSES[who];
    if (!w || !this._available(who) || !(i >= 0 && i < w.statements)) return { ok: false, lines: [], unlocked: [] };
    const st = this.witness[who];
    if (st.broken) return { ok: false, lines: [[who, this.tx('interro.alreadyBroken')]], unlocked: [] };
    if (!this.hasCard(cardId)) return { ok: false, lines: [['her', this.tx('interro.noCard')]], unlocked: [] };
    if (i === w.breakAt && w.accepts.includes(cardId)) {
      st.broken = true;
      const unlocked = this._unlock(w.unlocks);
      this.emit('broken', { who });
      return { ok: true, lines: this.lines(`witnesses.${who}.broken`), unlocked };
    }
    this._wrong('present');
    return { ok: false, lines: this.lines(`witnesses.${who}.wrong`), unlocked: [] };
  }

  // ---------- Notas ----------

  _noteCipher(i) {
    const n = NOTES[i];
    const given = this._get(`notes.${i}.cipher`);
    if (typeof given === 'string') return given;
    const plain = this.tx(`notes.${i}.plain`);
    if (n.type === 'cesar') return caesar(plain, n.shift);
    if (n.type === 'espejo') return [...plain].reverse().join('');
    return plain;
  }

  /** Recoger/leer una nota. → { readable, first, text } */
  noteFound(i, uv = false) {
    const n = NOTES[i];
    if (!n) return { readable: false, first: false, text: '' };
    const st = this.notes[i];
    const first = !st.found;
    st.found = true;
    if (n.uv && uv) st.revealed = true;
    if (!st.revealed) return { readable: false, first, text: this.tx('uv.blankNote') };
    return { readable: true, first, text: this.tx(`notes.${i}.found`) };
  }

  /** → { type, title, cipher, lines?, hint, blank? } */
  notePuzzle(i) {
    const n = NOTES[i];
    if (!n) return null;
    const st = this.notes[i];
    const base = { i, type: n.type, title: this.tx(`notes.${i}.title`), found: st.found, solved: st.solved };
    if (!st.found) return { ...base, cipher: '', hint: this.tx('libreta.noteLocked'), locked: true };
    if (!st.revealed) return { ...base, cipher: '', lines: [], hint: this.tx('uv.blankNote'), blank: true };
    if (n.type === 'acrostico') {
      const raw = this._get(`notes.${i}.lines`);
      const lines = Array.isArray(raw) && raw.length ? raw.map(String) : (this.missingTexts.add(`notes.${i}.lines`), [MISSING]);
      return { ...base, cipher: lines.join('\n'), lines, hint: this.tx(`notes.${i}.hint`), length: n.answer.length };
    }
    return { ...base, cipher: this._noteCipher(i), hint: this.tx(`notes.${i}.hint`), ...(st.solved ? { plain: this.tx(`notes.${i}.plain`) } : {}) };
  }

  /**
   * César: answer = desplazamiento para descifrar (caesar(cipher, -answer)); vale 3 (mód 26)
   * o el texto en claro. Espejo: true (o el texto en claro). Acróstico: la palabra.
   * → { ok, text, unlocked }
   */
  solveNote(i, answer) {
    const n = NOTES[i];
    if (!n) return { ok: false, text: '', unlocked: [] };
    const st = this.notes[i];
    if (!st.found) return { ok: false, text: this.tx('libreta.noteLocked'), unlocked: [] };
    if (!st.revealed) return { ok: false, text: this.tx('uv.blankNote'), unlocked: [] };
    if (st.solved) return { ok: true, text: this.tx(`notes.${i}.solved`), unlocked: [] };
    const plain = normalizeAnswer(this._get(`notes.${i}.plain`));
    let ok = false;
    if (n.type === 'cesar') ok = (typeof answer === 'number' && mod(answer, 26) === n.shift) || (typeof answer === 'string' && !!plain && normalizeAnswer(answer) === plain);
    else if (n.type === 'espejo') ok = answer === true || (typeof answer === 'string' && !!plain && normalizeAnswer(answer) === plain);
    else ok = normalizeAnswer(answer) === n.answer;
    if (!ok) return { ok: false, text: this.tx(`notes.${i}.wrong`), unlocked: [] };
    st.solved = true;
    const unlocked = this._unlock(n.unlocks || []);
    this.emit('noteSolved', { i });
    return { ok: true, text: this.tx(`notes.${i}.solved`), unlocked };
  }

  // ---------- Puerta ----------

  doorPuzzle() {
    return {
      title: this.tx('door.title'),
      question: this.tx('door.question'),
      statements: DOOR.who.map((who) => ({ who, name: this.tx(`suspects.${who}.name`), text: this.tx(`door.statements.${who}`) })),
      options: [...DOOR.who],
      solved: this.solved.door,
    };
  }

  /** → { ok, lines, unlocked } */
  solveDoor(who) {
    if (this.solved.door) return { ok: true, lines: this.lines('door.ok'), unlocked: [] };
    if (!doorSolutions().includes(who)) {
      this._wrong('door');
      return { ok: false, lines: this.lines('door.wrong'), unlocked: [] };
    }
    this.solved.door = true;
    const unlocked = this._unlock(['f-llave']);
    this.emit('doorOpen', {});
    return { ok: true, lines: this.lines('door.ok'), unlocked };
  }

  // ---------- Caja fuerte ----------

  get safeCode() {
    const c = this._get('safe.code');
    return typeof c === 'string' || typeof c === 'number' ? String(c) : '2114';
  }

  /** → { ok, text } */
  openSafe(code) {
    if (this.solved.safe) return { ok: true, text: this.tx('safe.already') };
    if (String(code ?? '').replace(/\D/g, '') !== this.safeCode) {
      this._wrong('safe');
      return { ok: false, text: this.tx('safe.wrong') };
    }
    this.solved.safe = true;
    this.emit('safeOpen', {});
    return { ok: true, text: this.tx('safe.ok') };
  }

  // ---------- Dactiloscopia ----------

  /** → { surface, title, intro, look, compare, locked, solved, options:[{who, name, pattern, text}] } */
  printPuzzle(surface) {
    const p = PRINTS[surface];
    if (!p) return null;
    const locked = p.needs === 'safe' && !this.solved.safe;
    return {
      surface,
      title: this.tx(`prints.surfaces.${surface}`),
      intro: locked ? this.tx('prints.locked') : this.tx('prints.intro'),
      look: this.tx(`prints.look.${surface}`),
      compare: this.tx('prints.compare'),
      locked,
      solved: this.solved.prints[surface],
      options: Object.entries(PRINT_PATTERNS).map(([who, pattern]) => ({ who, name: this.tx(`suspects.${who}.name`), pattern, text: this.tx(`prints.patterns.${pattern}`) })),
    };
  }

  /** → { ok, text, unlocked } (unlocked = ['huella-aleta'] o ['huella-cocker']) */
  matchPrint(surface, who) {
    const p = PRINTS[surface];
    if (!p) return { ok: false, text: '', unlocked: [] };
    if (p.needs === 'safe' && !this.solved.safe) return { ok: false, text: this.tx('prints.locked'), unlocked: [] };
    if (this.solved.prints[surface]) return { ok: true, text: this.tx('prints.already'), unlocked: [] };
    if (who !== p.who) {
      this._wrong('prints');
      return { ok: false, text: this.tx('prints.wrong'), unlocked: [] };
    }
    this.solved.prints[surface] = true;
    const placa = this._bag(p.id);
    this.emit('printMatch', { surface, id: p.id, placa });
    return { ok: true, text: `${this.tx(`prints.ok.${surface}`)} ${this.tx('custody.bagged', { n: placa })}`, unlocked: [p.id], placa };
  }

  // ---------- Foto rota ----------

  /** order[posición] = { piece, rot } (rot 0..3, cuartos de vuelta). → { ok, text, unlocked } */
  photoSolve(order) {
    if (this.photo.solved) return { ok: true, text: this.tx('photo.ok'), unlocked: [] };
    const n = this.photo.pieces.filter(Boolean).length;
    if (n < PHOTO_PIECES) return { ok: false, text: this.tx('photo.needPieces', { n }), unlocked: [] };
    const ok = Array.isArray(order) && order.length === PHOTO_PIECES && order.every((o, i) => o && Number(o.piece) === i && mod(Number(o.rot) || 0, 4) === 0);
    if (!ok) return { ok: false, text: this.tx('photo.wrong'), unlocked: [] };
    this.photo.solved = true;
    this.emit('photoSolved', {});
    this.emit('unlock', { ids: ['foto'] });
    return { ok: true, text: this.tx('photo.ok'), unlocked: ['foto'] };
  }

  // ---------- Línea de tiempo ----------

  _timelineHas(id) {
    return TIMELINE_SOURCES[id].some((src) => this.hasCard(src));
  }

  /** Tarjetas desbloqueadas, en orden revuelto. → [{ id, text }] */
  timelineCards() {
    return TIMELINE_SHUFFLE.filter((id) => this._timelineHas(id)).map((id) => ({ id, text: this.tx(`timeline.cards.${id}`) }));
  }

  timelineReady() {
    return TIMELINE.every((id) => this._timelineHas(id));
  }

  /** → { ok, text, unlocked, bad: [posiciones mal puestas] } */
  submitTimeline(ids) {
    if (this.solved.timeline) return { ok: true, text: this.tx('timeline.ok'), unlocked: [], bad: [] };
    if (!this.timelineReady()) {
      const n = TIMELINE.filter((id) => this._timelineHas(id)).length;
      return { ok: false, text: this.tx('timeline.need', { n }), unlocked: [], bad: [] };
    }
    const list = Array.isArray(ids) ? ids : [];
    const bad = TIMELINE.map((id, i) => (list[i] === id ? -1 : i)).filter((i) => i >= 0);
    if (bad.length || list.length !== TIMELINE.length) {
      this._wrong('timeline');
      return { ok: false, text: this.tx('timeline.wrong'), unlocked: [], bad };
    }
    this.solved.timeline = true;
    const unlocked = this._unlock(['f-sin-homicidio']);
    this.emit('timelineSolved', {});
    return { ok: true, text: this.tx('timeline.ok'), unlocked, bad: [] };
  }

  // ---------- Teoría del caso ----------

  /** → [{ charge, chargeTitle, slot, label, kind, options?:[{id, text}], value }] */
  theorySlots() {
    const out = [];
    for (const [charge, slots] of Object.entries(THEORY)) {
      for (const [slot, def] of Object.entries(slots)) {
        const s = { charge, chargeTitle: this.tx(`theory.charges.${charge}`), slot, label: this.tx(`theory.slots.${slot}`), kind: def.kind, value: this.theory[charge][slot] };
        if (def.kind === 'option') {
          s.options = def.options.map((id) => ({ id, text: def.options === HECHOS ? this.tx(`theory.hechos.${id}`) : this.tx(`suspects.${id}.name`) }));
        }
        out.push(s);
      }
    }
    return out;
  }

  setTheory(charge, slot, value) {
    if (!THEORY[charge]?.[slot]) return false;
    this.theory[charge][slot] = value ?? null;
    return true;
  }

  /** → { ok, bad: ['a.movil', ...], text } */
  checkTheory() {
    const bad = [];
    for (const [charge, slots] of Object.entries(THEORY)) {
      for (const [slot, def] of Object.entries(slots)) {
        const v = this.theory[charge][slot];
        const good = def.ok.includes(v) && (def.kind === 'option' || this.hasCard(v));
        if (!good) bad.push(`${charge}.${slot}`);
      }
    }
    if (bad.length) {
      if (!this.solved.theory) this._wrong('theory');
      return { ok: false, bad, text: this.tx('theory.wrong') };
    }
    const first = !this.solved.theory;
    this.solved.theory = true;
    if (first) this.emit('theorySolved', {});
    return { ok: true, bad, text: this.shadowRevealed ? this.tx('theory.ok') : this.tx('theory.okNeedShadow') };
  }

  get canRequestTrial() {
    return this.solved.theory && !!this.shadowRevealed;
  }

  // ---------- Juicio ----------

  get _trialTotal() {
    return OBJECTIONS.length + 2; // objeciones + ¿dónde está? + veredicto
  }

  /** Empieza (o retoma) la audiencia. null si aún no se puede. → paso actual + `intro` (lines). */
  startTrial() {
    if (!this.canRequestTrial) return null;
    if (!this.solved.trial) this.trial = { started: true, i: 0 };
    return { ...this.trialStep(), intro: this.lines('trial.open') };
  }

  /** → { i, total, speaker, text, kind:'objection'|'where'|'verdict', shout?, options?, lines? } */
  trialStep() {
    if (!this.trial.started) return null;
    const i = this.trial.i;
    const total = this._trialTotal;
    if (i < OBJECTIONS.length) {
      return { i, total, speaker: 'chif', kind: 'objection', shout: this.tx('trial.shout'), text: this.tx(`trial.objections.${i}.text`) };
    }
    if (i === OBJECTIONS.length) {
      return { i, total, speaker: 'tiana', kind: 'where', text: this.tx('trial.where.text'), options: WHERE.options.map((id) => ({ id, text: this.tx(`trial.where.options.${id}`) })) };
    }
    return { i: total - 1, total, speaker: 'tiana', kind: 'verdict', text: this.tx('trial.warrant'), lines: this.lines('trial.verdict') };
  }

  /** value: id de carta (objeciones) u opción de lugar. → { ok, lines, custody?, done? } */
  answerTrial(value) {
    const step = this.trialStep();
    if (!step) return { ok: false, lines: this.lines('trial.locked'), done: false };
    if (step.kind === 'verdict') return { ok: true, lines: [], done: true };

    if (step.kind === 'objection') {
      if (!this.hasCard(value)) return { ok: false, lines: this.lines('trial.noCard'), custody: false, done: false };
      if (!this.hasCustody(value)) {
        this._wrong('trial');
        return { ok: false, lines: this.lines('trial.inadmissible'), custody: false, done: false };
      }
      if (!OBJECTIONS[step.i].includes(value)) {
        this._wrong('trial');
        return { ok: false, lines: this.lines(`trial.objections.${step.i}.wrong`), custody: true, done: false };
      }
      this.trial.i++;
      return { ok: true, lines: this.lines(`trial.objections.${step.i}.ok`), custody: true, done: false };
    }

    // ¿Dónde está Pipu?
    if (value !== WHERE.answer) {
      this._wrong('trial');
      return { ok: false, lines: this.lines('trial.where.wrong'), done: false };
    }
    if (!WHERE.proof.some((id) => this.hasCard(id))) return { ok: false, lines: this.lines('trial.where.noProof'), done: false };
    this.trial.i++;
    this.solved.trial = true;
    this.emit('trialWon', {});
    return { ok: true, lines: [...this.lines('trial.where.ok'), ...this.lines('trial.verdict')], done: true };
  }

  /** Sentencia final para la escena de cierre. → { title, lines:[string], note } */
  sentence() {
    const raw = this._get('sentence.lines');
    const lines = Array.isArray(raw) && raw.length ? raw.map(String) : (this.missingTexts.add('sentence.lines'), [MISSING]);
    return { title: this.tx('sentence.title'), lines, note: this.tx('sentence.note') };
  }

  // ---------- Progreso ----------

  progress() {
    return {
      found: EVIDENCE_IDS.filter((id) => this.evidence[id].found).length,
      total: EVIDENCE_IDS.length,
      analyzed: LAB_IDS.filter((id) => this.evidence[id].analyzed).length,
      labTotal: LAB_IDS.length,
      cards: this.cards().length,
    };
  }
}
