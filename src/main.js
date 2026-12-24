// Arranque: une juego, dibujo, sonido, controles e interfaz.

import { CONFIG } from './config.js';
import { createGomitasLevel } from './levels/gomitas.js';
import { createPipuLevel } from './levels/pipu.js';
import { createTiempoLevel } from './levels/tiempo.js';
import { createNochebuenaLevel } from './levels/nochebuena.js';
import { createBarrioLevel } from './levels/barrio.js';
import { createTrineoLevel } from './levels/trineo.js';
import { createMenuLevel } from './levels/menu.js';
import { Game, STEP } from './game.js';
import { Renderer } from './renderer.js';
import { AudioKit } from './audio.js';
import { Input } from './input.js';
import { createAnuncio } from './navidad/anuncio.js';
import { createClave } from './navidad/clave.js';
import { foto } from './navidad/fotos.js';
import { EVIDENCE_IDS } from './case/caso.js';
import { createLibreta } from './case/ui-libreta.js';
import { createEscenas } from './case/ui-escenas.js';

const $ = (id) => document.getElementById(id);
const TX = CONFIG.texts;

const PT = TX.pipu;
const TT = TX.tiempo;
const levels = { menu: createMenuLevel(), gomitas: createGomitasLevel(), pipu: createPipuLevel(), tiempo: createTiempoLevel(), barrio: createBarrioLevel(), nochebuena: createNochebuenaLevel(), trineo: createTrineoLevel() };
const stage = $('stage');
const canvas = $('game');
const renderer = new Renderer(canvas, levels.menu, CONFIG);
const audio = new AudioKit(CONFIG.audio);
const input = new Input();
// La partida actual. En el menú se ve un escenario propio con todo el elenco.
let game = new Game(CONFIG, levels.menu, onGameEvent);
let level = levels.menu;

let paused = false;
let talkOpen = false; // primer plano de quien habla
let talkAt = 0;
let trialToast = false; // ya se avisó de que se puede pedir audiencia
let busy = false; // transición en curso

// Interfaz del caso (nivel 2): la libreta y las escenas (interrogatorio, lab, juicio...).
const caseDeps = { root: $('case-ui'), sprites: renderer.S, sfx: (n) => audio.sfx(n), texts: PT };
const libreta = createLibreta(caseDeps);
const escenas = createEscenas(caseDeps);
const caseOpen = () => libreta.isOpen() || escenas.isOpen();
let view = { scale: 1, css: 1, left: 0, top: 0 };

// ------------------------------------------------------------
// Textos
// ------------------------------------------------------------
document.title = TX.title;
const words = TX.title.split(' ');
$('title-text').innerHTML = '';
words.forEach((w, i) => {
  const s = document.createElement('span');
  s.textContent = w + (i < words.length - 1 ? ' ' : '');
  if (i > 0) s.className = 'word2';
  $('title-text').append(s);
});
$('subtitle').textContent = TX.subtitle;
let claveLista = false;
const clave = createClave({ T: TX.barrio.clave, sfx: (n) => audio.sfx(n) });
document.querySelectorAll('.btn.level').forEach((b) => {
  const t = TX.levels[b.dataset.level];
  b.querySelector('.lv-tag').textContent = t.tag;
  b.querySelector('.lv-name').textContent = t.name;
  b.querySelector('.lv-desc').textContent = t.desc;
  // Mientras esté sellado, la tarjeta del nivel 5 dice cómo se abre.
  if (b.id === 'btn-level5') {
    const aviso = () => {
      const cerrado = clave.sellada;
      b.classList.toggle('cerrado', cerrado);
      b.querySelector('.lv-desc').textContent = cerrado ? TX.barrio.clave.cerrada.menu : t.desc;
    };
    aviso();
    setInterval(aviso, 1000);
  }
  b.addEventListener('click', () => {
    // El nivel 5 está sellado: pide la contraseña secreta y luego el acertijo (una vez por visita).
    if (b.id !== 'btn-level5' || claveLista) { beginGame(b.dataset.level); return; }
    if (busy) return;
    audio.unlock();
    audio.sfx('click');
    clave.open(() => { claveLista = true; beginGame(b.dataset.level); });
  });
});
$('btn-menu').textContent = TX.menu;
$('btn-menu2').textContent = TX.menu;
$('btn-examine').textContent = PT.hud.examine;
$('btn-uv').setAttribute('aria-label', PT.hud.uvHint);
$('rotate-hint').textContent = TX.rotateHint;
$('btn-resume').textContent = TX.resume;
$('btn-restart2').textContent = TX.restart;
$('btn-replay').textContent = TX.replay;
// Llena la hoja con una carta. `L.foto` (opcional) es el dibujo que la acompaña.
function setLetter(L) {
  const f = L.foto ? foto(L.foto, renderer.S, CONFIG) : null;
  $('letter-foto').hidden = !f;
  $('screen-letter').classList.toggle('con-foto', !!f);
  if (f) $('letter-canvas').getContext('2d').drawImage(f, 0, 0);
  $('btn-letter').textContent = L.button;
  $('letter-to').textContent = L.to;
  $('letter-closing').textContent = L.closing || '';
  $('letter-sign').textContent = L.sign || '';
  $('letter-body').textContent = '';
  for (const p of L.body) {
    const el = document.createElement('p');
    el.textContent = p;
    $('letter-body').append(el);
  }
}

// Gomitas del logo y casillas del HUD
// Iconos del logo: una gomita (nivel 1) y Pipu (nivel 2)
document.querySelectorAll('.logo-icon').forEach((c, i) => icon(c, i ? renderer.S.pipu.awake : renderer.S.gomitas[0]));
let slots = [];
// Nivel 2: una casilla por evidencia distinta del mapa (los 4 pedazos de foto comparten una).
const slotKinds = () => EVIDENCE_IDS.filter((id) => game.clues.some((c) => c.kind === id));
function buildSlots() {
  $('slots').textContent = '';
  slots = Array.from({ length: game.mode === 'pipu' ? slotKinds().length : game.total }, () => {
    const c = document.createElement('canvas');
    c.width = 12;
    c.height = 14;
    $('slots').append(c);
    return c;
  });
}
// Dibuja un sprite centrado en un canvas pequeño.
function icon(c, sp) {
  const x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height);
  x.drawImage(sp.c, (c.width - sp.w) >> 1, (c.height - sp.h) >> 1);
}

// ------------------------------------------------------------
// Controles táctiles
// ------------------------------------------------------------
input.bindPad($('pad-move'));
input.bindPad($('pad-jump'));
input.onAction = (a) => {
  if (talkOpen) return; // el primer plano se cierra con Enter o un toque
  if (letterOpen() && a !== 'mute') { if (a === 'pause') closeLetter(); return; }
  if (a === 'mute') toggleSound();
  else if (caseOpen()) { if (a === 'notes' && libreta.isOpen()) libreta.close(); } // la libreta y las escenas se cierran solas con Escape
  else if (a === 'pause') togglePause();
  else if (a === 'notes') openNotes();
  else if (a === 'uv' && !paused && !busy) game.toggleUv();
  else if (a === 'examine' && !paused && !busy) game.examine();
};
function enableTouchUI() {
  if (document.body.classList.contains('touch')) return;
  document.body.classList.add('touch');
  $('touch').hidden = false;
  $('hint').textContent = TX.hintTouch;
  buildKeys();
  resize();
}
$('hint').textContent = TX.hintKeyboard;
if (window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0) enableTouchUI();
window.addEventListener('touchstart', enableTouchUI, { once: true, passive: true });
// Tocar o hacer clic sobre un personaje (o una nota) vuelve a mostrar su texto.
// En primera persona (nivel 5), arrastrar es mirar y un toque corto es usar lo que hay delante.
let mirada = null;
canvas.addEventListener('pointerdown', (e) => {
  if (paused || busy) return;
  if (game.look) {
    mirada = { id: e.pointerId, x: e.clientX, x0: e.clientX, t: e.timeStamp };
    try { canvas.setPointerCapture(e.pointerId); } catch { /* puntero ya liberado */ }
    return;
  }
  const r = canvas.getBoundingClientRect();
  const wx = ((e.clientX - r.left) / r.width) * canvas.width + Math.round(game.cam.x);
  const wy = ((e.clientY - r.top) / r.height) * canvas.height + Math.round(game.cam.y);
  game.tapAt(wx, wy);
});
canvas.addEventListener('pointermove', (e) => {
  if (!mirada || e.pointerId !== mirada.id || paused) return;
  game.look?.(((e.clientX - mirada.x) / canvas.getBoundingClientRect().width) * 2.8);
  mirada.x = e.clientX;
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, (e) => {
  if (!mirada || e.pointerId !== mirada.id) return;
  const toque = type === 'pointerup' && Math.abs(e.clientX - mirada.x0) < 8 && e.timeStamp - mirada.t < 300;
  mirada = null;
  if (toque && game.state === 'playing' && !paused && !busy) game.examine();
});
// Nada de menús, zoom ni desplazamientos accidentales.
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.scrolly')) e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', (e) => e.preventDefault());

// ------------------------------------------------------------
// Tamaño: escala entera para que los píxeles queden nítidos
// ------------------------------------------------------------
function resize() {
  const r = stage.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 4);
  const pw = Math.round(r.width * dpr);
  const ph = Math.round(r.height * dpr);
  const scale = Math.max(1, Math.floor(Math.min(ph / 176, pw / 256)));
  const vw = Math.min(level.width, Math.ceil(pw / scale));
  const vh = Math.min(level.height, Math.ceil(ph / scale));
  const css = scale / dpr;
  view = { scale, css, left: Math.round((r.width - vw * css) / 2), top: Math.round((r.height - vh * css) / 2) };
  if (canvas.width !== vw || canvas.height !== vh) renderer.resize(vw, vh);
  canvas.style.width = `${vw * css}px`;
  canvas.style.height = `${vh * css}px`;
  canvas.style.left = `${view.left}px`;
  canvas.style.top = `${view.top}px`;
  game.setView(vw, vh);
  const u = Math.min(r.width / 100, r.height / 56, 11);
  document.documentElement.style.setProperty('--u', `${u.toFixed(2)}px`);
  renderer.draw(game);
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);

// ------------------------------------------------------------
// HUD
// ------------------------------------------------------------
function drawPortrait() {
  const c = $('portrait');
  const x = c.getContext('2d');
  const her = renderer.S.her;
  x.clearRect(0, 0, 16, 14);
  x.drawImage(her.head.c, 0, 0);
  x.drawImage((game.mode === 'tiempo' ? her.facesTiempo : her.faces)[game.mood].c, 5, 6);
}

// Texto bajo el contador del nivel 2: avanza con las evidencias y avisa cuando ya hay teoría.
function casePhase() {
  const P = PT.phases;
  if (game.canAccuse) return P[P.length - 1];
  if (game.count === 0) return P[0];
  if (game.count === game.total) return P[P.length - 2];
  return P[1 + Math.floor((game.count / game.total) * (P.length - 3))];
}

function updateHud(pop) {
  const S = renderer.S;
  const pipu = game.mode === 'pipu';
  const calm = game.mode === 'tiempo';
  const MT = game.mod && TX[game.mode]; // textos de un nivel de Navidad
  const kinds = pipu ? slotKinds() : null;
  slots.forEach((c, i) => {
    const item = pipu ? { kind: kinds[i], collected: game.clues.some((x) => x.kind === kinds[i] && x.collected) } : game.gomitas[i];
    const got = item.collected;
    if (MT) icon(c, renderer.mod?.icon?.(renderer, item, got) || (got ? S.gomitas[0] : S.gomitaGhost));
    else if (pipu) icon(c, (got ? S.clues : S.clueGhost)[item.kind]);
    else if (calm) icon(c, (got ? S.pieces : S.pieceGhost)[item.kind]);
    else icon(c, got ? S.gomitas[item.color] : S.gomitaGhost);
    if (!got) c.classList.remove('got');
    else if (!c.classList.contains('got')) c.classList.add('got');
  });
  $('gomitas-text').textContent = `${MT ? MT.label : pipu ? PT.hud.evidence : calm ? TT.piecesLabel : TX.gomitasLabel}: ${game.count} / ${game.total}`;
  $('mood-text').textContent = MT ? MT.moods[game.mood] : pipu ? casePhase() : (calm ? TT.moods : TX.moods)[game.mood];
  $('btn-notes').classList.toggle('ready', game.canAccuse);
  $('btn-uv').classList.toggle('on', !!game.uv);
  $('btn-uv').setAttribute('aria-pressed', game.uv ? 'true' : 'false');
  $('hearts-text').textContent = `${game.heartCount}`;
  drawPortrait();
  if (pop) {
    const p = $('portrait');
    p.classList.remove('pop');
    void p.offsetWidth;
    p.classList.add('pop');
  }
}

// Controles a la vista: abajo a la izquierda con teclado; en el teléfono, arriba
// debajo del contador, con lo que hace cada botón.
function buildKeys() {
  const box = $('keys');
  box.textContent = '';
  const touch = document.body.classList.contains('touch');
  const C = touch ? TX.controlsTouch : TX.controls;
  const common = game.mod && TX[game.mode].controlsOnly ? [] : C.common;
  const list = [...common, ...(game.mode === 'pipu' ? C.pipu : []), ...((game.mod && TX[game.mode][touch ? 'controlsTouch' : 'controls']) || [])];
  for (const [key, what] of list) {
    const item = document.createElement('span');
    const k = document.createElement('kbd');
    k.textContent = key;
    item.append(k, ` ${what}`);
    box.append(item);
  }
}

// Avisos (uno tras otro)
const toasts = [];
let toastTimer = null;
let toastKey = null;
// key: los avisos con la misma clave se reemplazan (p. ej. prender y apagar la UV).
function toast(text, key = null) {
  if (key) {
    for (let i = toasts.length - 1; i >= 0; i--) if (toasts[i].key === key) toasts.splice(i, 1);
    if (toastTimer && toastKey === key) {
      $('toast').textContent = text;
      return;
    }
  }
  toasts.push({ text, key });
  if (!toastTimer) nextToast();
}
function nextToast() {
  const el = $('toast');
  const next = toasts.shift();
  if (!next) {
    el.hidden = true;
    toastTimer = null;
    toastKey = null;
    return;
  }
  el.hidden = true;
  void el.offsetWidth;
  el.textContent = next.text;
  // En el teléfono los controles están arriba: el aviso sale debajo de ellos.
  const keys = $('keys');
  const under = document.body.classList.contains('touch') && !$('hud').hidden && keys.offsetHeight;
  el.style.top = under ? `${Math.round(keys.getBoundingClientRect().bottom - stage.getBoundingClientRect().top + 8)}px` : '';
  el.hidden = false;
  toastKey = next.key;
  toastTimer = setTimeout(nextToast, 2300);
}
function clearToasts() {
  toasts.length = 0;
  clearTimeout(toastTimer);
  toastTimer = null;
  toastKey = null;
  $('toast').hidden = true;
}

// Globos de diálogo: siguen al personaje que habla (ella, él, Arya, sospechosos...).
const bubbleEls = { her: $('bubble-her'), him: $('bubble-him') };
function bubbleEl(who) {
  if (!bubbleEls[who]) {
    const el = document.createElement('div');
    el.className = `bubble ${who}`;
    el.hidden = true;
    $('bubble-him').after(el);
    bubbleEls[who] = el;
  }
  return bubbleEls[who];
}
function syncBubbles() {
  const sw = stage.clientWidth;
  const placed = [];
  for (const who in bubbleEls) {
    if (!game.bubbles[who]) {
      bubbleEls[who].hidden = true;
      bubbleEls[who].dataset.id = '';
    }
  }
  for (const who in game.bubbles) {
    const b = game.bubbles[who];
    if (!b) continue;
    const el = bubbleEl(who);
    if (el.dataset.id !== String(b.id)) {
      el.dataset.id = String(b.id);
      el.textContent = b.text;
      el.hidden = false;
      el.classList.remove('in');
      void el.offsetWidth;
      el.classList.add('in');
    }
    const pos = game.speakerPos(who);
    const sx = view.left + (pos.x - Math.round(game.cam.x)) * view.css;
    const sy = view.top + (pos.y - Math.round(game.cam.y)) * view.css;
    const bw = el.offsetWidth;
    const bh = el.offsetHeight;
    const tail = bh * 0.3;
    if (sx < -40 || sx > sw + 40) {
      el.style.visibility = 'hidden';
      continue;
    }
    el.style.visibility = '';
    const left = Math.max(6, Math.min(sw - bw - 6, sx - bw / 2));
    let top = Math.max(4, sy - bh - tail);
    // Si varios hablan a la vez, que no se pisen.
    for (const prev of placed) {
      if (left < prev.left + prev.w && left + bw > prev.left && top < prev.top + prev.h && top + bh > prev.top) {
        top = Math.max(4, prev.top - bh - 6);
        if (top < prev.top + prev.h && top + bh > prev.top) top = prev.top + prev.h + 6;
      }
    }
    el.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
    el.style.setProperty('--tail', `${Math.max(12, Math.min(bw - 12, sx - left))}px`);
    placed.push({ left, top, w: bw, h: bh });
  }
}

// ------------------------------------------------------------
// Primer plano: al tocar a un sospechoso del nivel 2 para interrogarlo, la cámara
// corta a su carita en grande con el texto abajo. Enter o un toque para seguir.
// ------------------------------------------------------------
function openCloseup(who) {
  const b = game.bubbles[who];
  if (!b) return;
  delete game.bubbles[who]; // el texto va en el primer plano, no en el globo
  const S = renderer.S;
  const cv = $('cu-face');
  const x = cv.getContext('2d');
  x.clearRect(0, 0, 20, 20);
  cv.classList.toggle('reflect', who === 'reflejo');
  if (who === 'him') {
    x.drawImage(S.him.torso.hold.c, 2, 12);
    x.drawImage(S.him.head.c, 2, 4);
    x.drawImage(S.him.faces.nervous.c, 6, 9);
  } else if (who === 'her' || who === 'reflejo') {
    // Su reflejo es ella misma, al revés y siempre en paz.
    const r = who === 'reflejo';
    const k = r ? 'f' : 'c';
    x.drawImage(S.her.torso.idle[k], 2, 15);
    x.drawImage(S.her.head[k], 2, 3);
    x.drawImage(S.her.facesTiempo[r ? 5 : game.mood][k], r ? 5 : 7, 9);
  } else icon(cv, S[who]);
  $('cu-name').textContent = (game.mod && TX[game.mode].names?.[who]) || TT.names[who] || PT.suspects[who === 'him' ? 'nico' : who].name;
  $('cu-text').textContent = b.text;
  $('cu-next').textContent = PT.next;
  paused = true;
  talkOpen = true;
  talkAt = performance.now();
  input.clear();
  const el = $('closeup');
  el.hidden = true;
  void el.offsetWidth; // reinicia la animación de entrada
  el.hidden = false;
  setBodyState();
}

function closeCloseup() {
  // Un pequeño margen para que el mismo toque que lo abrió no lo cierre.
  if (!talkOpen || performance.now() - talkAt < 350) return;
  talkOpen = false;
  paused = false;
  $('closeup').hidden = true;
  input.clear();
  last = performance.now();
  setBodyState();
  // Conversación de varias líneas (el reflejo del nivel 3): abre la siguiente.
  if (game.dialog) game.advanceDialog();
}
$('closeup').addEventListener('click', closeCloseup);
window.addEventListener('keydown', (e) => {
  if (!talkOpen || e.repeat) return;
  if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape' || e.code === 'NumpadEnter') {
    e.preventDefault();
    closeCloseup();
  }
});

// ------------------------------------------------------------
// Caso (nivel 2): libreta, escenas y juicio. Mientras alguna está abierta el
// juego queda en pausa; al cerrarse, sigue donde iba.
// ------------------------------------------------------------
function openCase(open) {
  if (game.mode !== 'pipu' || game.state !== 'playing' || paused || busy || talkOpen) return;
  paused = true;
  input.clear();
  updateExamine(true);
  open();
  setBodyState();
}

function resumeCase() {
  if (caseOpen() || busy) return;
  paused = false;
  input.clear();
  last = performance.now();
  updateHud(false);
  setBodyState();
}

function openNotes() {
  openCase(() => libreta.open(game.case, { onClose: resumeCase, onRequestTrial: openTrial }));
}

// SOLICITAR AUDIENCIA: la libreta se cierra (el juego sigue en pausa) y empieza el juicio.
function openTrial() {
  audio.playMusic('trial');
  escenas.trial(game.case, {
    onWon,
    onClose: () => {
      audio.playMusic('mystery'); // se salió a medias: el caso sigue
      resumeCase();
    },
  });
}

// Juicio ganado: orden de allanamiento → corte a la camita de Arya.
function onWon() {
  busy = true;
  setTimeout(() => $('fade').classList.add('on'), 200);
  setTimeout(() => {
    busy = false;
    paused = false;
    last = performance.now();
    game.startCaseEnding();
    setBodyState();
    $('fade').classList.remove('on');
  }, 550);
}

const SCENES = {
  door: () => escenas.door(game.case, { onClose: resumeCase }),
  safe: () => escenas.safe(game.case, { onClose: resumeCase }),
  lab: () => escenas.lab(game.case, { onClose: resumeCase }),
};
function openStation({ type, surface }) {
  openCase(() => (type === 'print' ? escenas.prints(game.case, surface, { onClose: resumeCase }) : SCENES[type]()));
}

// El botón EXAMINAR solo se ve junto a una estación.
let examineShown = false;
function updateExamine(force) {
  const label = game.mod?.actionLabel?.(game);
  if (label && $('btn-examine').textContent !== label) $('btn-examine').textContent = label;
  const show = (!!game.nearStation || !!label) && (game.state === 'playing' || !!game.mod?.espera?.(game)) && !paused;
  if (show === examineShown && !force) return;
  examineShown = show;
  $('btn-examine').hidden = !show;
}

$('btn-notes').addEventListener('click', openNotes);
$('btn-uv').addEventListener('click', () => { if (!paused && !busy) game.toggleUv(); });
$('btn-examine').addEventListener('click', () => { if (!paused && !busy) game.examine(); });
// Con otro dedo ya apoyado (SALTAR) el navegador no genera el clic: se atiende el toque.
$('btn-examine').addEventListener('pointerdown', (e) => { if (!e.isPrimary && !paused && !busy) game.examine(); });

// ------------------------------------------------------------
// Lo que pasa en el juego → sonido e interfaz
// ------------------------------------------------------------
function onGameEvent(name, data) {
  switch (name) {
    case 'talk':
      audio.sfx('talk');
      if (data.closeup && game.state === 'playing') openCloseup(data.who);
      break;
    case 'jump': case 'land': case 'spring': case 'splash': case 'respawn': case 'poof': case 'bark': case 'burp': case 'reveal':
      audio.sfx(name);
      if (name === 'reveal') { maybeTrialToast(); updateHud(false); } // la sombra da la cara
      break;
    case 'sting':
      audio.sfx('sting');
      break;
    case 'paper':
      audio.sfx('page');
      if (data?.readable && data.note === 2) toast(PT.uv.revealed);
      break;
    case 'clue':
      audio.sfx('clue');
      setTimeout(() => audio.sfx('placa'), 220);
      if (data.text) toast(data.text);
      updateHud(true);
      break;
    case 'witness':
      openCase(() => escenas.interrogate(game.case, data.who, { onClose: resumeCase }));
      break;
    case 'station':
      openStation(data);
      break;
    case 'uv':
      audio.sfx('uv');
      toast(data.on ? PT.uv.on : PT.uv.off, 'uv');
      updateHud(false);
      break;
    case 'act': {
      const a = PT.acts[data.act - 1];
      if (a) toast(`${a.title}\n${a.sub}`);
      break;
    }
    case 'case:doorOpen': case 'case:safeOpen': case 'case:evidence': case 'case:caseWrong':
      updateHud(false);
      break;
    case 'case:theorySolved':
      maybeTrialToast();
      updateHud(false);
      break;
    case 'heart':
      audio.sfx('heart');
      $('hearts-text').textContent = `${data.hearts}`;
      break;
    case 'gomita':
      audio.sfx('gomita');
      updateHud(true);
      break;
    case 'allGomitas':
      setTimeout(() => audio.sfx('celebrate'), 450);
      toast(TX.allGomitas);
      break;
    case 'piece':
      audio.sfx('piece');
      audio.setLayer(data.count); // la música va sumando instrumentos
      updateHud(true);
      break;
    case 'allPieces':
      toast(game.mod ? TX[game.mode].allPieces : TT.allPieces);
      break;
    case 'thought': case 'mirror':
      audio.sfx(name);
      break;
    case 'letter':
      // La carta del final: se abre sola y se guarda con el botón.
      $('bigtext').textContent = '';
      openLetters(game.mod?.cartas?.(game) || [game.mod ? TX[game.mode].letter : TT.letter]);
      break;
    case 'musica': // el nivel cambia la música, o la apaga (cual: null)
      if (data.cual) audio.playMusic(data.cual); else audio.stopMusic();
      break;
    case 'carta': // una carta a mitad del nivel (ventanas del 5)
      openLetters(data.cartas);
      break;
    case 'endingStart':
      clearToasts();
      $('hud').hidden = true;
      $('bigtext').textContent = '';
      $('win-card').hidden = true;
      $('screen-win').hidden = false;
      input.clear();
      audio.sfx('goal');
      if (game.mode === 'tiempo') audio.setLayer(5);
      else if (game.mod) { audio.setLayer(9); audio.playMusic(TX[game.mode].musicEnd); }
      else audio.playMusic('love');
      break;
    case 'bigText': {
      audio.sfx('love');
      const el = $('bigtext');
      el.textContent = '';
      [...(game.mod ? TX[game.mode].bigText : game.mode === 'pipu' ? PT.bigText : game.mode === 'tiempo' ? TT.bigText : TX.bigText)].forEach((ch, i) => {
        const s = document.createElement('span');
        s.textContent = ch;
        s.style.animationDelay = `${i * 0.06}s, ${i * 0.06 + 0.5}s`;
        el.append(s);
      });
      break;
    }
    case 'won': {
      const calm = data.mode === 'tiempo';
      const MT = game.mod && TX[game.mode];
      const canStay = calm || !!MT?.stay;
      const W = MT ? MT : data.mode === 'pipu' ? PT : calm ? TT : TX;
      $('final-message').textContent = W.finalMessage;
      $('final-note').textContent = W.finalNote;
      $('final-stats').textContent = MT
        ? `${MT.label}: ${data.count} / ${data.total}   ·   ${MT.heartsLabel}: ${data.hearts} / ${data.heartsTotal}`
        : data.mode === 'pipu'
        ? `${PT.hud.evidence}: ${data.count} / ${data.total}   ·   ${PT.hud.wrong}: ${data.wrong}`
        : calm
          ? `${TT.piecesLabel}: ${data.count} / ${data.total}   ·   ${TT.dropsLabel}: ${data.hearts} / ${data.heartsTotal}`
          : `${TX.gomitasLabel}: ${data.count} / ${data.total}   ·   ${TX.heartsLabel}: ${data.hearts} / ${data.heartsTotal}`;
      // En el nivel 3 no hay "volver a jugar": se puede quedar un rato más o ir al menú.
      $('btn-replay').hidden = canStay;
      $('btn-stay').hidden = !canStay;
      $('win-card').hidden = false;
      $(canStay ? 'btn-stay' : 'btn-replay').focus({ preventScroll: true });
      break;
    }
    default:
      // Niveles de Navidad: { toast: texto } muestra un aviso; el nombre suena si tiene efecto.
      if (game.mod) {
        audio.sfx(name);
        if (data?.toast) toast(data.toast);
        updateHud(false);
      }
  }
}

function maybeTrialToast() {
  if (trialToast || !game.canAccuse) return;
  trialToast = true;
  toast(PT.libreta.trialReady);
}

// «Quedarme un rato más»: vuelve a caminar por el mundo ya con color.
$('btn-stay').addEventListener('click', () => {
  if (busy || !game.freeRoam()) return;
  audio.sfx('click');
  $('screen-win').hidden = true;
  $('win-card').hidden = true;
  $('bigtext').textContent = '';
  $('hud').hidden = false;
  input.clear();
  updateHud(false);
  setBodyState();
  document.activeElement?.blur?.();
});

// ------------------------------------------------------------
// Cartas: una o varias seguidas. A mitad del nivel el juego queda en pausa;
// en la escena final, al cerrar la última sigue el cartel de cierre.
// ------------------------------------------------------------
let letters = [];
let letterAt = 0;
const letterOpen = () => !$('screen-letter').hidden;
function openLetters(list) {
  if (!list.length || letterOpen()) return;
  letters = [...list];
  if (game.state === 'playing') {
    paused = true;
    input.clear();
    setBodyState();
  }
  $('screen-letter').hidden = false;
  showLetter();
}
function showLetter() {
  audio.sfx('page');
  setLetter(letters.shift());
  letterAt = performance.now();
  const el = $('screen-letter').querySelector('.letter');
  el.classList.remove('abre');
  void el.offsetWidth; // reinicia la animación de abrir
  el.classList.add('abre');
  el.scrollTop = 0;
  $('letter-foto').nextElementSibling.scrollTop = 0;
  $('btn-letter').focus({ preventScroll: true });
}
function closeLetter() {
  // Un margen para que la tecla o el toque con que venía saltando no la cierre.
  if (!letterOpen() || busy || performance.now() - letterAt < 700) return;
  audio.sfx('click');
  if (letters.length) { showLetter(); return; }
  $('screen-letter').hidden = true;
  if (game.state === 'playing') {
    paused = false;
    input.clear();
    last = performance.now();
    setBodyState();
    document.activeElement?.blur?.();
  } else game.letterRead();
}
$('btn-letter').addEventListener('click', closeLetter);
// Dejar apretado Espacio no pasa las cartas de largo.
$('btn-letter').addEventListener('keydown', (e) => { if (e.repeat) e.preventDefault(); });

function setBodyState() {
  document.body.className = document.body.className.replace(/\bstate-\w+/g, '').trim() + ` state-${paused ? 'paused' : game.state}`;
  document.body.dataset.level = game.mode;
  input.enabled = game.state !== 'title';
}

// ------------------------------------------------------------
// Estados: empezar, pausar, reiniciar
// ------------------------------------------------------------
function beginGame(id = game.mode) {
  if (busy) return;
  busy = true;
  audio.unlock();
  audio.sfx('click');
  $('fade').classList.add('on');
  setTimeout(() => {
    hideScreens();
    level = levels[id];
    game = new Game(CONFIG, level, onGameEvent);
    renderer.setLevel(level);
    game.setView(canvas.width, canvas.height);
    game.start();
    $('btn-stay').textContent = (game.mod ? TX[id].stay : TT.stay) || '';
    $('btn-examine').textContent = PT.hud.examine;
    prevState = game.state;
    acc = 0;
    // El botón grande del teléfono: saltar, o caminar si es en primera persona.
    const grande = document.querySelector('.tbtn.jump');
    grande.dataset.action = game.look ? 'up' : 'jump';
    grande.querySelector('span').textContent = game.look ? TX[id].jumpLabel : 'SALTAR';
    grande.setAttribute('aria-label', game.look ? 'Caminar' : 'Saltar');
    buildSlots();
    buildKeys();
    $('hud').hidden = false;
    $('btn-notes').hidden = id !== 'pipu';
    $('btn-uv').hidden = id !== 'pipu';
    updateHud(false);
    setBodyState();
    audio.resume();
    audio.setLayer(0);
    audio.playMusic(game.mod ? TX[id].music : id === 'pipu' ? 'mystery' : id === 'tiempo' ? 'tiempo' : 'garden');
    (game.mod ? TX[id].intro : id === 'pipu' ? PT.intro : id === 'tiempo' ? TT.intro : TX.intro).forEach((t) => toast(t));
    if (id === 'pipu' && !document.body.classList.contains('touch')) toast(PT.introKeys);
    $('fade').classList.remove('on');
    busy = false;
    document.activeElement?.blur?.();
  }, 260);
}

function hideScreens() {
  if (libreta.isOpen()) libreta.close();
  if (escenas.isOpen()) escenas.close();
  paused = false;
  trialToast = false;
  clearToasts();
  letters = [];
  input.clear();
  talkOpen = false;
  for (const id of ['screen-title', 'screen-pause', 'screen-win', 'screen-letter', 'closeup', 'win-card']) $(id).hidden = true;
  $('btn-examine').hidden = true;
  examineShown = false;
  $('bigtext').textContent = '';
}

// Volver al menú de niveles.
function toMenu() {
  if (busy) return;
  busy = true;
  audio.sfx('click');
  $('fade').classList.add('on');
  setTimeout(() => {
    hideScreens();
    audio.resume();
    audio.stopMusic();
    level = levels.menu;
    game = new Game(CONFIG, level, onGameEvent);
    renderer.setLevel(level);
    game.setView(canvas.width, canvas.height);
    prevState = game.state;
    $('hud').hidden = true;
    $('screen-title').hidden = false;
    setBodyState();
    $('fade').classList.remove('on');
    busy = false;
    $('btn-level1').focus({ preventScroll: true });
  }, 260);
}

function setPaused(p, title = TX.pauseTitle) {
  if (talkOpen || caseOpen() || letterOpen()) return;
  if (p === paused || (p && game.state !== 'playing') || busy) return;
  paused = p;
  input.clear();
  $('pause-title').textContent = title;
  $('screen-pause').hidden = !p;
  if (p) {
    audio.sfx('click');
    setTimeout(() => paused && audio.suspend(), 80);
    $('btn-resume').focus({ preventScroll: true });
  } else {
    audio.resume();
    last = performance.now();
    document.activeElement?.blur?.();
  }
  setBodyState();
}
const togglePause = () => setPaused(!paused);

function toggleSound() {
  audio.unlock();
  audio.setMuted(!audio.muted);
  syncSound();
  if (!audio.muted) audio.sfx('click');
}
function syncSound() {
  $('btn-sound').classList.toggle('off', audio.muted);
  $('btn-sound2').textContent = audio.muted ? TX.soundOff : TX.soundOn;
}
syncSound();

$('btn-replay').addEventListener('click', () => beginGame());
$('btn-restart2').addEventListener('click', () => beginGame());
$('btn-menu').addEventListener('click', toMenu);
$('btn-menu2').addEventListener('click', toMenu);
$('btn-pause').addEventListener('click', () => setPaused(true));
$('btn-restart').addEventListener('click', () => setPaused(true, TX.restartTitle));
$('btn-resume').addEventListener('click', () => setPaused(false));
$('btn-sound').addEventListener('click', toggleSound);
$('btn-sound2').addEventListener('click', toggleSound);

// Pantalla completa (si el navegador la permite)
const root = document.documentElement;
if (!root.requestFullscreen) $('btn-full').hidden = true;
$('btn-full').addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else {
      await root.requestFullscreen();
      await screen.orientation?.lock?.('landscape').catch(() => {});
    }
  } catch { /* no disponible: se juega igual */ }
});

// Al cambiar de pestaña o bloquear el teléfono: pausa automática.
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    input.clear();
    if (game.state === 'playing' && !caseOpen() && !letterOpen()) setPaused(true);
    else audio.suspend(); // con la libreta o una escena abierta no se cierra nada
  } else if (!paused || caseOpen() || letterOpen()) {
    audio.resume();
    last = performance.now();
  }
});
window.addEventListener('pagehide', () => input.clear());

// ------------------------------------------------------------
// Bucle principal: simulación a paso fijo, dibujo en cada cuadro
// ------------------------------------------------------------
let last = performance.now();
let acc = 0;
let prevState = game.state;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1; // tras un parón no se "teletransporta" nada
  if (dt < 0) dt = 0;
  if (!paused) {
    acc += dt;
    const inp = input.state();
    let n = 0;
    while (acc >= STEP && n < 16 && !paused) {
      game.step(STEP, inp);
      acc -= STEP;
      n++;
    }
    if (n === 16) acc = 0;
  }
  if (game.state !== prevState) {
    prevState = game.state;
    setBodyState();
  }
  updateExamine(false);
  // Nivel 4: si ella vuela por detrás del contador, se vuelve translúcido.
  $('hud').classList.toggle('behind', game.mode === 'trineo' && game.state === 'playing' && game.player.y < 76);
  renderer.draw(game);
  syncBubbles();
}

setBodyState();
resize();
drawPortrait();
requestAnimationFrame(frame);
$('btn-level1').focus({ preventScroll: true });

// Promoción de los niveles nuevos, apenas entra a la página.
createAnuncio({
  T: TX.anuncio,
  sprites: { hoy: renderer.S.arya.sit, luego: renderer.S.envelope },
  onJugar: () => beginGame('trineo'),
  onCerrar: () => $('btn-level1').focus({ preventScroll: true }),
}).open();

// Para depurar y para las pruebas automáticas.
window.__gomitas = { get game() { return game; }, get level() { return level; }, levels, renderer, input, audio, libreta, escenas, STEP, isPaused: () => paused };
