// ============================================================
//  El asesinato de Pipu · Escenas del caso (interfaz DOM)
//  Interrogatorio (estilo Ace Attorney), laboratorio (microscopio),
//  dactiloscopia, caja fuerte, puerta «¿quién miente?» y el juicio.
//  Toda la lógica vive en CaseFile (src/case/caso.js); aquí solo se pinta y
//  se llaman sus métodos. Textos: CONFIG.texts.pipu (parámetro `texts`).
//  Clases CSS con prefijo `es-` (case-escenas.css). Diseño: .kiro/caso-pipu/DISENO.md §4.4
// ============================================================

import { PRINTS, PRINT_PATTERNS, doorSolutions } from './caso.js';

const FALLBACK_NAMES = { her: 'Gabis', arya: 'Arya', pipu: 'Pipu', chif: 'Chif', tiana: 'Tiana', carino: 'Cariñosito', nico: 'Mi bobio' };
// Dactiloscopia: lienzo (px lógicos) y recuadro centrado donde está la huella.
const PW = 48;
const PH = 36;
const PBOX = 28;
const POX = (PW - PBOX) >> 1;
const POY = (PH - PBOX) >> 1;
const REVEAL_AT = 0.6; // fracción del recuadro espolvoreada para que aparezca la huella
const DUST_BANDS = 4; // pasos del botón ESPOLVOREAR (cada uno cubre una franja)
const TYPE_MS = 26; // velocidad del «tipeo» (2 letras por tic)

/**
 * @param {{ root: HTMLElement, sprites: object, sfx: (name: string) => void, texts: object }} deps
 */
export function createEscenas({ root, sprites, sfx, texts } = {}) {
  const doc = root?.ownerDocument || globalThis.document;
  const host = root || doc.body;
  const S = sprites || {};
  const TX = texts && typeof texts === 'object' ? texts : {};
  let cur = null; // escena abierta
  let seq = 0;
  let keyBound = false;

  // ---------- Utilidades ----------
  const play = (name) => {
    if (!name) return;
    try { sfx?.(name); } catch { /* sin sonido no pasa nada */ }
  };
  const get = (path) => {
    let v = TX;
    for (const k of path.split('.')) {
      if (v == null || typeof v !== 'object') return undefined;
      v = v[k];
    }
    return v;
  };
  /** Texto por ruta con respaldo; {var} → vars.var. */
  const t = (path, fallback = '', vars) => {
    let v = get(path);
    if (typeof v !== 'string') v = fallback;
    if (vars) v = v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
    return v;
  };
  const btnText = (key, fallback) => t(`buttons.${key}`, fallback);
  /** Guion [[quién, texto]] desde los textos, con respaldo. */
  const linesAt = (path, fallback) => {
    const v = get(path);
    return Array.isArray(v) && v.length ? v : fallback;
  };
  const nameOf = (who) => t(`names.${who}`, '') || t(`suspects.${who}.name`, '') || FALLBACK_NAMES[who] || String(who || '');
  const reduced = () => {
    try { return !!doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches; } catch { return false; }
  };
  const now = () => (globalThis.performance?.now?.() ?? Date.now());
  const later0 = (fn) => { if (typeof fn === 'function') Promise.resolve().then(() => safeCall(fn)); };
  function safeCall(fn, ...args) {
    try { fn?.(...args); } catch (err) { console.error('[escenas]', err); }
  }

  /** Mini-hiperscript: h('button', { class, text, onclick, 'aria-label' }, ...hijos) */
  function h(tag, props = {}, ...kids) {
    const e = doc.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : String(v));
    }
    for (const c of kids.flat()) if (c != null && c !== false) e.append(c);
    return e;
  }
  const button = (props, ...kids) => h('button', { type: 'button', ...props }, ...kids);

  // ---------- Pixel art ----------
  function ctx(cv) {
    try {
      const x = cv.getContext?.('2d') || null;
      if (x) x.imageSmoothingEnabled = false;
      return x;
    } catch { return null; }
  }
  function blit(x, sp, dx, dy) {
    if (x && sp?.c) {
      try { x.drawImage(sp.c, dx, dy); } catch { /* sprite roto: se ignora */ }
    }
  }
  /** Canvas cuadrado con el sprite centrado (lo escala el CSS, pixelado). */
  function spriteCanvas(sp, cls = '', size) {
    const n = size || Math.max(sp?.w || 12, sp?.h || 12);
    const cv = h('canvas', { class: `es-pix ${cls}`.trim(), width: n, height: n, 'aria-hidden': 'true' });
    blit(ctx(cv), sp, (n - (sp?.w || 0)) >> 1, (n - (sp?.h || 0)) >> 1);
    return cv;
  }
  function charSprite(who) {
    if (who === 'arya') return S.arya?.sit || S.arya?.stand;
    if (who === 'pipu') return S.pipu?.awake;
    if (who === 'judge') return S.tianaJudge || S.tiana;
    return S[who]?.c ? S[who] : null;
  }
  /** Retrato de 20x20 (como el primer plano de main.js). */
  function drawPortrait(cv, who) {
    const x = ctx(cv);
    if (!x) return;
    x.clearRect(0, 0, cv.width, cv.height);
    if (who === 'her') {
      blit(x, S.her?.torso?.idle, 2, 15);
      blit(x, S.her?.head, 2, 3);
      blit(x, S.her?.faces?.[3], 7, 9);
    } else if (who === 'nico' || who === 'him') {
      blit(x, S.him?.torso?.hold, 2, 12);
      blit(x, S.him?.head, 2, 4);
      blit(x, S.him?.faces?.happy, 6, 9);
    } else {
      const sp = charSprite(who) || S.cardIcons?.testimony;
      blit(x, sp, (cv.width - (sp?.w || 0)) >> 1, (cv.height - (sp?.h || 0)) >> 1);
    }
  }
  function portraitCanvas(who, cls = '') {
    const cv = h('canvas', { class: `es-pix es-portrait ${cls}`.trim(), width: 20, height: 20, 'aria-hidden': 'true' });
    drawPortrait(cv, who);
    return cv;
  }
  /** Icono de carta: igual que en la libreta. */
  function cardCanvas(card) {
    const ic = card?.icon || {};
    if (card?.type === 'fact') return spriteCanvas(S.cardIcons?.fact, 'es-cardicon');
    if (ic.sprite === 'char') return portraitCanvas(ic.key, 'es-cardicon');
    return spriteCanvas(S.clues?.[ic.key] || S.cardIcons?.[card?.type] || S.cardIcons?.evidence, 'es-cardicon');
  }
  const stamp = (text, cls = '') => h('span', { class: `es-stamp ${cls}`.trim(), text });

  // ---------- Montaje de escenas ----------
  function activeOutside() {
    const a = doc.activeElement;
    return a && a !== doc.body && !host.contains(a) ? a : null;
  }

  /** Crea el overlay de una escena (cerrando la anterior sin callbacks). */
  function mount(kind, cf, opts, title, sub) {
    const prevFocus = cur ? cur.returnFocus : activeOutside();
    if (cur) teardown(cur);
    const id = `es-title-${++seq}`;
    const sc = { kind, cf, opts: opts || {}, alive: true, timers: new Set(), intervals: new Set(), returnFocus: prevFocus, talking: null, picker: null, bannerSkip: null, won: false, st: {} };
    sc.title = h('h2', { class: 'es-title', id, text: title });
    sc.sub = h('span', { class: 'es-sub', text: sub || '' });
    sc.closeBtn = button({ class: 'btn small alt es-close', 'data-k': 'close', text: btnText('close', 'CERRAR'), onclick: () => userClose(sc) });
    sc.body = h('div', { class: `es-body scrolly es-body-${kind}` });
    sc.msg = h('p', { class: 'es-msg', role: 'status', 'aria-live': 'polite' });
    sc.news = h('div', { class: 'es-new', hidden: true });
    sc.foot = h('div', { class: 'es-foot' }, sc.msg, sc.news);
    sc.box = h('div', { class: `panel es-box es-box-${kind}` },
      h('div', { class: 'es-head' }, h('div', { class: 'es-heads' }, sc.title, sc.sub), sc.closeBtn),
      sc.body, sc.foot);
    sc.talkEl = buildTalk(sc);
    sc.pickerEl = h('div', { class: 'es-picker-layer', hidden: true });
    sc.bannerEl = h('div', { class: 'es-banner', hidden: true, 'aria-hidden': 'true' });
    sc.live = h('p', { class: 'es-sr', 'aria-live': 'assertive' });
    sc.el = h('section', { class: `screen dim es-screen es-${kind}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id },
      sc.box, sc.talkEl, sc.pickerEl, sc.bannerEl, sc.live);
    host.append(sc.el);
    cur = sc;
    if (!keyBound) {
      doc.addEventListener('keydown', onKey, true);
      keyBound = true;
    }
    play('page');
    return sc;
  }

  function teardown(sc) {
    sc.alive = false;
    for (const id of sc.timers) clearTimeout(id);
    for (const id of sc.intervals) clearInterval(id);
    sc.timers.clear();
    sc.intervals.clear();
    sc.talking = null;
    sc.picker = null;
    sc.el.remove();
    if (cur === sc) cur = null;
  }

  /** Cierra la escena. `callOnClose`: avisar con opts.onClose. */
  function closeScene(sc, callOnClose) {
    if (!sc?.alive) return;
    const a = doc.activeElement;
    const hadFocus = sc.el.contains(a);
    teardown(sc);
    if (keyBound && !cur) {
      doc.removeEventListener('keydown', onKey, true);
      keyBound = false;
    }
    const back = sc.returnFocus;
    if (back?.isConnected) back.focus?.({ preventScroll: true });
    else if (hadFocus) a?.blur?.();
    if (callOnClose) safeCall(sc.opts.onClose);
  }
  /** Botón CERRAR / Escape: si el juicio ya se ganó, termina con onWon. */
  function userClose(sc) {
    if (!sc?.alive) return;
    if (sc.won) return finishWon(sc);
    play('page');
    closeScene(sc, true);
  }
  function finishWon(sc) {
    if (!sc?.alive) return;
    closeScene(sc, false);
    safeCall(sc.opts.onWon);
  }

  function later(sc, fn, ms) {
    const id = setTimeout(() => {
      sc.timers.delete(id);
      if (sc.alive) fn();
    }, ms);
    sc.timers.add(id);
    return id;
  }

  // ---------- Teclado y foco ----------
  function focusables(scope) {
    return [...scope.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
      .filter((x) => x.getAttribute('tabindex') !== '-1' && !x.disabled && !x.closest('[hidden], [inert]'));
  }
  function focusEl(el) {
    try { el?.focus?.({ preventScroll: true }); } catch { /* nada */ }
  }
  function focusFirst(sc) {
    focusEl(focusables(sc.body)[0] || sc.closeBtn);
  }
  function refocus(sc, k) {
    const el = k ? sc.el.querySelector(`[data-k="${String(k).replace(/["\\]/g, '\\$&')}"]`) : null;
    if (el && !el.disabled && !el.closest('[hidden]')) focusEl(el);
    else focusFirst(sc);
  }
  function trap(e, sc) {
    const f = sc.picker ? focusables(sc.pickerEl) : sc.talking ? [sc.closeBtn, sc.tBox] : focusables(sc.el);
    e.preventDefault();
    if (!f.length) return;
    const i = f.indexOf(doc.activeElement);
    const j = i < 0 ? (e.shiftKey ? f.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length;
    focusEl(f[j]);
  }

  /** Teclado (fase de captura en el documento): la escena se come las teclas para que no muevan a la detective. */
  function onKey(e) {
    const sc = cur;
    if (!sc) return;
    if (e.code === 'KeyM') return; // silencio sigue llegando al juego
    e.stopPropagation();
    const k = e.key;
    const go = k === 'Enter' || k === ' ' || e.code === 'Space' || e.code === 'NumpadEnter';
    if (k === 'Escape') {
      e.preventDefault();
      if (sc.picker) closePicker(sc);
      else userClose(sc);
      return;
    }
    if (k === 'Tab') { trap(e, sc); return; }
    if (sc.bannerSkip) {
      if (go) { e.preventDefault(); sc.bannerSkip(); }
      return;
    }
    if (sc.talking) {
      if (go && e.target !== sc.closeBtn) {
        e.preventDefault();
        if (!e.repeat) advance(sc);
      }
      return;
    }
    if (sc.picker) return;
    if (sc.onKey) safeCall(sc.onKey, e);
  }

  // ---------- Render con foco estable ----------
  function rerender(sc, focusK) {
    if (!sc?.alive) return;
    const a = doc.activeElement;
    const k = focusK || (sc.body.contains(a) ? a?.closest?.('[data-k]')?.dataset.k : null);
    const top = sc.body.scrollTop;
    sc.body.textContent = '';
    try { sc.draw?.(sc.body); } catch (err) { console.error('[escenas]', err); }
    sc.body.scrollTop = top;
    if (sc.talking || sc.picker) return;
    if (k) refocus(sc, k);
  }
  function say(sc, text, bad = false) {
    sc.msg.textContent = text || '';
    sc.msg.classList.toggle('es-bad', !!bad);
    if (bad && text) shake(sc.msg);
  }
  function shake(el) {
    if (!el || reduced()) return;
    el.classList.remove('es-shake');
    void el.offsetWidth; // reinicia la animación
    el.classList.add('es-shake');
  }
  function setInert(sc, on) {
    for (const el of [sc.body, sc.foot]) {
      el.inert = on;
      if (on) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    }
  }

  // ---------- Reproductor de diálogo ----------
  function buildTalk(sc) {
    sc.tFace = h('canvas', { class: 'es-pix es-face', width: 20, height: 20, 'aria-hidden': 'true' });
    sc.tName = h('b', { class: 'es-talk-name' });
    sc.tText = h('p', { class: 'es-talk-text' });
    sc.tCount = h('span', { class: 'es-talk-count', 'aria-hidden': 'true' });
    sc.tBox = h('div', { class: 'panel es-talk-box', role: 'button', tabindex: '0' },
      sc.tName, sc.tText, sc.tCount,
      h('span', { class: 'es-talk-next', 'aria-hidden': 'true', text: t('next', 'Enter o toca para seguir') }));
    const el = h('div', { class: 'es-talk', hidden: true },
      h('div', { class: 'es-talk-in' }, h('div', { class: 'es-face-wrap' }, sc.tFace), sc.tBox));
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      advance(sc);
    });
    return el;
  }

  /** Muestra las líneas [quién, texto] una a una. → Promise (no se resuelve si se cierra la escena). */
  function talk(sc, lines) {
    const list = (Array.isArray(lines) ? lines : [])
      .filter((l) => Array.isArray(l) && l.length >= 2)
      .map((l) => [String(l[0]), String(l[1])]);
    if (!sc?.alive || !list.length) return Promise.resolve();
    return new Promise((resolve) => {
      const a = doc.activeElement;
      const backK = sc.el.contains(a) && a !== sc.tBox ? a?.closest?.('[data-k]')?.dataset.k : null;
      sc.talking = { lines: list, i: 0, typing: false, resolve, backK };
      sc.talkEl.hidden = false;
      setInert(sc, true);
      showLine(sc);
      focusEl(sc.tBox);
    });
  }
  function showLine(sc) {
    const T = sc.talking;
    const [who, text] = T.lines[T.i];
    drawPortrait(sc.tFace, who);
    sc.tFace.classList.remove('es-pop');
    void sc.tFace.offsetWidth;
    sc.tFace.classList.add('es-pop');
    sc.tBox.dataset.who = who;
    sc.tName.textContent = nameOf(who);
    sc.tCount.textContent = T.lines.length > 1 ? `${T.i + 1}/${T.lines.length}` : '';
    sc.live.textContent = `${nameOf(who)}: ${text}`;
    if (sc.onSpeaker) safeCall(sc.onSpeaker, who);
    play('talk');
    stopTyping(sc);
    if (reduced() || text.length < 3) {
      sc.tText.textContent = text;
      return;
    }
    T.typing = true;
    let n = 0;
    sc.tText.textContent = '';
    const id = setInterval(() => {
      if (!sc.alive || sc.talking !== T) return clearInterval(id);
      n += 2;
      sc.tText.textContent = text.slice(0, n);
      if (n >= text.length) stopTyping(sc);
    }, TYPE_MS);
    T.timer = id;
    sc.intervals.add(id);
  }
  function stopTyping(sc) {
    const T = sc.talking;
    if (!T) return;
    if (T.timer) {
      clearInterval(T.timer);
      sc.intervals.delete(T.timer);
      T.timer = null;
    }
    if (T.typing) sc.tText.textContent = T.lines[T.i][1];
    T.typing = false;
  }
  function advance(sc) {
    const T = sc.talking;
    if (!T) return;
    if (T.typing) return stopTyping(sc); // saltar el tipeo
    if (T.i + 1 < T.lines.length) {
      T.i++;
      showLine(sc);
      return;
    }
    stopTyping(sc);
    sc.talking = null;
    sc.talkEl.hidden = true;
    setInert(sc, false);
    if (sc.onSpeaker) safeCall(sc.onSpeaker, null);
    refocus(sc, T.backK);
    T.resolve();
  }

  // ---------- Banner «¡PROTESTO!» ----------
  function banner(sc, text, sounds = [], ms = 1300) {
    return new Promise((resolve) => {
      if (!sc.alive) return;
      const b = sc.bannerEl;
      b.replaceChildren(h('span', { class: 'es-banner-text', text }));
      b.classList.toggle('es-still', reduced());
      b.hidden = false;
      sc.live.textContent = text;
      play(sounds[0]);
      if (sounds[1]) later(sc, () => play(sounds[1]), 480);
      let done = false;
      const end = () => {
        if (done) return;
        done = true;
        sc.bannerSkip = null;
        b.hidden = true;
        b.onclick = null;
        resolve();
      };
      sc.bannerSkip = end;
      b.onclick = end;
      later(sc, end, reduced() ? Math.min(ms, 800) : ms);
    });
  }

  // ---------- Selector de cartas ----------
  function openPicker(sc, { title, trial = false, onPick }) {
    const cards = sc.cf.cards?.() || [];
    const a = doc.activeElement;
    const backK = sc.body.contains(a) ? a?.closest?.('[data-k]')?.dataset.k : null;
    const id = `es-pick-${++seq}`;
    const noChain = t('custody.states.needsLab', 'Requiere lab');
    const list = h('ul', { class: 'es-pick-list scrolly' });
    for (const c of cards) {
      const bad = trial && !sc.cf.hasCustody?.(c.id);
      list.append(h('li', {},
        button({
          class: `es-pick es-pick-${c.type}${bad ? ' es-nochain' : ''}`, 'data-k': `pick-${c.id}`,
          'aria-label': `${c.name}. ${c.text}${bad ? `. ${noChain}` : ''}`,
          onclick: () => {
            closePicker(sc, false);
            safeCall(onPick, c.id);
          },
        }, cardCanvas(c), h('span', { class: 'es-pick-body' }, h('b', { text: c.name }), h('span', { text: c.text })),
        bad ? h('span', { class: 'es-seal', text: noChain }) : null)));
    }
    const panel = h('div', { class: 'panel es-picker', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': id },
      h('div', { class: 'es-picker-head' },
        h('h3', { id, text: title }),
        button({ class: 'btn small alt', 'data-k': 'pick-cancel', text: btnText('cancel', 'CANCELAR'), onclick: () => closePicker(sc) })),
      cards.length ? list : h('p', { class: 'es-empty', text: t('interro.noCards', 'Todavía no tienes cartas. ¡A investigar!') }));
    sc.pickerEl.replaceChildren(panel);
    sc.pickerEl.hidden = false;
    sc.picker = { backK };
    setInert(sc, true);
    play('page');
    focusEl(focusables(list)[0] || focusables(panel)[0]);
  }
  function closePicker(sc, refocusBack = true) {
    if (!sc.picker) return;
    const { backK } = sc.picker;
    sc.picker = null;
    sc.pickerEl.hidden = true;
    sc.pickerEl.textContent = '';
    setInert(sc, false);
    if (refocusBack) refocus(sc, backK);
  }

  // ---------- Cartas nuevas ----------
  function showNew(sc, ids) {
    if (!ids?.length) {
      sc.news.hidden = true;
      sc.news.textContent = '';
      return;
    }
    const byId = new Map((sc.cf.cards?.() || []).map((c) => [c.id, c]));
    const list = ids.map((id) => byId.get(id) || (id === 'foto' ? byId.get('foto-pedazo') : null)).filter(Boolean);
    if (!list.length) return;
    const title = t('interro.newCards', 'Cartas nuevas');
    sc.news.replaceChildren(
      h('b', { class: 'es-new-title', text: title }),
      h('ul', { class: 'es-new-list' }, list.map((c) => h('li', { class: `es-new-item es-pick-${c.type}` }, cardCanvas(c), h('span', { text: c.name })))));
    sc.news.hidden = false;
    sc.live.textContent = `${title}: ${list.map((c) => c.name).join(', ')}`;
    play('clue');
  }

  // ============================================================
  //  1. Interrogatorio
  // ============================================================
  function interrogate(cf, who, opts = {}) {
    const tm = cf?.testimony?.(who);
    if (!tm) { later0(opts?.onClose); return; }
    const sc = mount('interro', cf, opts, t('interro.title', 'INTERROGATORIO'), [tm.name, tm.kind].filter(Boolean).join(' · '));
    sc.who = who;
    sc.st = { i: 0 };
    if (!tm.available) {
      // Nico antes de desenmascarar a la sombra: texto de bloqueo y fuera.
      sc.draw = (b) => b.append(h('div', { class: 'es-interro es-locked' },
        h('div', { class: 'es-frame' }, portraitCanvas(who, 'es-wface es-dark')),
        h('p', { class: 'es-lead', text: t('interro.locked', '') })));
      rerender(sc);
      focusEl(sc.closeBtn);
      talk(sc, cf.open(who)).then(() => closeScene(sc, true));
      return;
    }
    sc.draw = (b) => drawInterro(sc, b);
    sc.onKey = (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepStatement(sc, -1, 'prev'); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); stepStatement(sc, 1, 'next'); }
    };
    const lines = cf.open(who);
    rerender(sc);
    focusFirst(sc);
    talk(sc, lines).then(() => {
      if (!sc.alive) return;
      showNew(sc, lines.unlocked);
      rerender(sc, 'press');
    });
  }

  function stepStatement(sc, d, k) {
    const n = sc.cf.testimony(sc.who)?.statements.length || 1;
    sc.st.i = (sc.st.i + d + n) % n;
    play('page');
    rerender(sc, k);
    const s = sc.cf.testimony(sc.who).statements[sc.st.i];
    sc.live.textContent = `${t('interro.statements', 'Declaraciones')} ${sc.st.i + 1}/${n}: ${s.text}`;
  }

  function drawInterro(sc, b) {
    const tm = sc.cf.testimony(sc.who);
    const n = tm.statements.length;
    const i = Math.min(sc.st.i, n - 1);
    const s = tm.statements[i];
    const contra = tm.broken && tm.breakAt === i;
    const label = `${t('interro.statements', 'Declaraciones')} ${i + 1}/${n}`;
    const witness = h('div', { class: 'es-witness' },
      h('div', { class: `es-frame${tm.broken ? ' es-broken' : ''}` },
        portraitCanvas(sc.who, 'es-wface'),
        tm.broken ? stamp(t('interro.brokenStamp', 'ROTO'), 'es-stamp-roto') : null),
      h('b', { class: 'es-wname', text: tm.name }),
      h('span', { class: 'es-wkind', text: tm.kind }));
    const nav = h('div', { class: 'es-nav' },
      button({ class: 'btn small alt es-arrow', 'data-k': 'prev', 'aria-label': t('interro.prev', 'Declaración anterior'), text: '◀', onclick: () => stepStatement(sc, -1, 'prev') }),
      h('blockquote', { class: `es-statement${s.pressed ? ' es-pressed' : ''}${contra ? ' es-contra' : ''}` },
        h('span', { class: 'es-snum', text: label }),
        h('q', { text: s.text }),
        s.pressed ? h('span', { class: 'es-tag', text: t('interro.pressedTag', '✓ presionada') }) : null,
        contra ? h('span', { class: 'es-tag es-tag-contra', text: t('interro.contraTag', '¡contradicción!') }) : null),
      button({ class: 'btn small alt es-arrow', 'data-k': 'next', 'aria-label': t('interro.next', 'Declaración siguiente'), text: '▶', onclick: () => stepStatement(sc, 1, 'next') }));
    const dots = h('ol', { class: 'es-dots', 'aria-hidden': 'true' },
      tm.statements.map((x, j) => h('li', { class: `${j === i ? 'es-on' : ''}${x.pressed ? ' es-done' : ''}`.trim() })));
    const actions = h('div', { class: 'es-actions' },
      button({ class: 'btn es-press', 'data-k': 'press', text: btnText('press', 'PRESIONAR'), onclick: () => doPress(sc) }),
      tm.broken ? null : button({ class: 'btn alt es-present', 'data-k': 'present', text: btnText('present', 'PRESENTAR'), onclick: () => openPicker(sc, { title: t('interro.pick', 'Escoge una carta para presentar'), onPick: (id) => doPresent(sc, id) }) }));
    b.append(h('div', { class: 'es-interro' }, witness,
      h('div', { class: 'es-testimony' }, nav, dots, actions,
        h('p', { class: 'es-hint', text: tm.broken ? t('interro.alreadyBroken', '') : t('interro.hint', '') }))));
  }

  async function doPress(sc) {
    play('click');
    showNew(sc, []);
    const r = sc.cf.press(sc.who, sc.st.i);
    await talk(sc, r.lines);
    if (!sc.alive) return;
    showNew(sc, r.unlocked);
    rerender(sc, 'press');
  }

  async function doPresent(sc, cardId) {
    play('present');
    showNew(sc, []);
    say(sc, '');
    const r = sc.cf.present(sc.who, sc.st.i, cardId);
    if (r.ok) {
      await banner(sc, t('interro.objection', t('trial.shout', '¡PROTESTO!')), ['objection', 'break']);
      if (!sc.alive) return;
      rerender(sc);
      await talk(sc, r.lines);
      if (!sc.alive) return;
      say(sc, t('interro.broken', '¡TESTIMONIO ROTO!'));
      showNew(sc, r.unlocked);
      rerender(sc, 'press');
      return;
    }
    play('wrong');
    shake(sc.body);
    await talk(sc, r.lines);
    if (!sc.alive) return;
    rerender(sc, 'present');
  }

  // ============================================================
  //  2. Laboratorio de campo
  // ============================================================
  function lab(cf, opts = {}) {
    if (!cf) { later0(opts?.onClose); return; }
    const sc = mount('lab', cf, opts, t('lab.title', 'LABORATORIO DE CAMPO'), t('lab.intro', ''));
    sc.st = { id: null, res: null, fresh: false };
    sc.draw = (b) => (sc.st.id ? drawLabItem(sc, b) : drawLabList(sc, b));
    rerender(sc);
    focusFirst(sc);
  }

  function drawLabList(sc, b) {
    const list = sc.cf.labList();
    if (!list.length) {
      b.append(h('div', { class: 'es-labempty' }, spriteCanvas(S.furniture?.labtable, 'es-labtable'), h('p', { class: 'es-empty', text: t('lab.empty', 'No hay evidencias pendientes de lab.') })));
      return;
    }
    b.append(h('ul', { class: 'es-lablist' }, list.map((it) => {
      const state = it.analyzed ? t('custody.states.analyzed', 'Analizada') : t('custody.states.needsLab', 'Pendiente');
      return h('li', {}, button({
        class: `es-labitem${it.analyzed ? ' es-done' : ''}`, 'data-k': `lab-${it.id}`, 'aria-label': `${it.name}: ${state}`,
        onclick: () => {
          sc.st = { id: it.id, res: null, fresh: true };
          play('microscope');
          say(sc, '');
          rerender(sc, 'opt-0');
        },
      }, spriteCanvas(S.clues?.[it.id] || S.cardIcons?.evidence, 'es-cardicon'),
      h('b', { text: it.name }),
      h('span', { class: `es-seal${it.analyzed ? ' es-seal-ok' : ''}`, text: state })));
    })));
  }

  /** Evidencia «al microscopio»: el sprite en un portaobjetos, grande y pixelado. */
  function microCanvas(id) {
    const sp = S.clues?.[id];
    const n = Math.max(14, (sp?.w || 8) + 6, (sp?.h || 8) + 6);
    const cv = h('canvas', { class: 'es-pix es-micro', width: n, height: n, 'aria-hidden': 'true' });
    const x = ctx(cv);
    if (x) {
      x.fillStyle = '#f6f1dc';
      x.fillRect(0, 0, n, n);
      x.fillStyle = '#ece4c6';
      for (let i = 0; i < n; i += 3) x.fillRect((i * 7) % n, (i * 5) % n, 1, 1);
      blit(x, sp, (n - (sp?.w || 0)) >> 1, (n - (sp?.h || 0)) >> 1);
    }
    return cv;
  }

  function drawLabItem(sc, b) {
    const id = sc.st.id;
    const q = sc.cf.labQuestion(id);
    if (!q) { sc.st.id = null; return drawLabList(sc, b); }
    const scope = h('div', { class: `es-scope${sc.st.fresh && !reduced() ? ' es-focusing' : ''}`, role: 'img', 'aria-label': `${q.name}: ${q.look}` },
      microCanvas(id), h('span', { class: 'es-reticle', 'aria-hidden': 'true' }));
    sc.st.fresh = false;
    const info = h('div', { class: 'es-labinfo' }, h('h3', { class: 'es-h3', text: q.name }), h('p', { class: 'es-look', text: q.look }));
    const qid = `es-q-${seq}`;
    if (q.analyzed) {
      const text = sc.st.res?.ok ? sc.st.res.text : sc.cf.analyze(id, null).text;
      info.append(stamp(t('lab.stamp', 'DICTAMEN PERICIAL'), 'es-stamp-ok'), h('p', { class: 'es-result', text }));
    } else {
      info.append(h('p', { class: 'es-question', id: qid, text: q.question }),
        h('div', { class: 'es-options', role: 'group', 'aria-labelledby': qid },
          q.options.map((o, i) => button({
            class: `btn small es-opt${sc.st.res && !sc.st.res.ok && sc.st.res.opt === o.id ? ' es-wrong' : ''}`,
            'data-k': `opt-${i}`, text: o.text, onclick: () => doAnalyze(sc, o.id, i),
          }))));
    }
    info.append(button({ class: 'btn small alt es-back', 'data-k': 'back', text: btnText('back', 'VOLVER'), onclick: () => { const k = `lab-${id}`; sc.st = { id: null, res: null }; play('page'); rerender(sc, k); } }));
    b.append(h('div', { class: 'es-lab' }, scope, info));
  }

  function doAnalyze(sc, opt, i) {
    const r = sc.cf.analyze(sc.st.id, opt);
    sc.st.res = { ...r, opt };
    if (r.ok) {
      play('reveal');
      const left = sc.cf.labList().filter((x) => !x.analyzed).length;
      say(sc, left ? t('custody.chain', '') : t('lab.done', ''));
      rerender(sc, 'back');
    } else {
      play('wrong');
      say(sc, r.text, true);
      rerender(sc, `opt-${i}`);
      shake(sc.body.querySelector('.es-options'));
    }
  }

  // ============================================================
  //  3. Dactiloscopia
  // ============================================================
  function prints(cf, surface, opts = {}) {
    const pz = cf?.printPuzzle?.(surface);
    if (!pz) { later0(opts?.onClose); return; }
    const sc = mount('prints', cf, opts, t('prints.title', 'DACTILOSCOPIA'), pz.title);
    const who = PRINTS[surface]?.who;
    const pattern = PRINT_PATTERNS[who] || 'aleta';
    const st = (sc.st = {
      surface, who, pattern, mask: patternMask(pattern, PBOX, PBOX), dust: new Uint8Array(PW * PH),
      revealed: !!pz.solved, steps: 0, res: null, lastSfx: -1e9, dragging: false, pid: null, last: null, meter: null,
    });
    if (st.revealed) st.dust.fill(1);
    st.cv = h('canvas', { class: 'es-pix es-dust', width: PW, height: PH, role: 'img' });
    bindDust(sc);
    sc.draw = (b) => drawPrints(sc, b);
    rerender(sc);
    paintDust(sc);
    if (pz.solved) say(sc, t('prints.already', ''));
    focusFirst(sc);
  }

  function dustFraction(st) {
    let n = 0;
    for (let y = POY; y < POY + PBOX; y++) for (let x = POX; x < POX + PBOX; x++) n += st.dust[y * PW + x];
    return n / (PBOX * PBOX);
  }

  function drawPrints(sc, b) {
    const st = sc.st;
    const pz = sc.cf.printPuzzle(st.surface);
    if (pz.locked) {
      b.append(h('div', { class: 'es-locked' },
        spriteCanvas(S.safe?.closed, 'es-safe-pix'),
        h('p', { class: 'es-lead', text: pz.intro }),
        button({ class: 'btn alt', 'data-k': 'back', text: btnText('back', 'VOLVER'), onclick: () => userClose(sc) })));
      return;
    }
    const pct = Math.min(100, Math.round((dustFraction(st) / REVEAL_AT) * 100));
    st.cv.setAttribute('aria-label', st.revealed ? pz.look : pz.intro);
    st.meter = st.revealed ? null : h('span', { class: 'es-meter-bar', style: `width:${pct}%` });
    const left = h('div', { class: 'es-dustcol' },
      h('div', { class: `es-dustframe es-surf-${st.surface}` }, st.cv, pz.solved ? stamp(t('prints.stamp', 'LEVANTADA'), 'es-stamp-ok') : null),
      h('p', { class: 'es-look', text: st.revealed ? pz.look : pz.intro }),
      st.revealed ? null : h('div', { class: 'es-dustrow' },
        button({ class: 'btn small es-dustbtn', 'data-k': 'dust', text: btnText('dust', 'ESPOLVOREAR'), onclick: () => dustStep(sc) }),
        h('div', { class: 'es-meter', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': btnText('dust', 'ESPOLVOREAR') }, st.meter)));
    const qid = `es-cmp-${seq}`;
    const right = h('div', { class: 'es-fichas-col' },
      h('h3', { class: 'es-h3', id: qid, text: pz.compare }),
      h('div', { class: 'es-fichas', role: 'group', 'aria-labelledby': qid }, pz.options.map((o) => {
        const ok = pz.solved && o.who === st.who;
        const bad = st.res && !st.res.ok && st.res.who === o.who;
        return button({
          class: `es-ficha${ok ? ' es-ok' : ''}${bad ? ' es-wrong' : ''}`, 'data-k': `f-${o.who}`,
          disabled: !st.revealed || pz.solved, 'aria-label': `${o.name}: ${o.text}`,
          onclick: () => doMatch(sc, o.who),
        }, fichaCanvas(o.pattern), h('b', { text: o.name }), h('span', { text: o.text }));
      })));
    b.append(h('div', { class: 'es-prints' }, left, right));
  }

  function bindDust(sc) {
    const st = sc.st;
    const cv = st.cv;
    const pos = (e) => {
      const r = cv.getBoundingClientRect?.() || {};
      const w = r.width || PW;
      const hh = r.height || PH;
      return [((e.clientX - (r.left || 0)) / w) * PW, ((e.clientY - (r.top || 0)) / hh) * PH];
    };
    cv.addEventListener('pointerdown', (e) => {
      if (st.revealed || sc.talking) return;
      e.preventDefault();
      try { cv.setPointerCapture?.(e.pointerId); } catch { /* puntero ya liberado */ }
      st.dragging = true;
      st.pid = e.pointerId;
      st.last = pos(e);
      brush(sc, st.last, st.last);
    });
    cv.addEventListener('pointermove', (e) => {
      if (!st.dragging || e.pointerId !== st.pid) return;
      const p = pos(e);
      brush(sc, st.last, p);
      st.last = p;
    });
    for (const ty of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      cv.addEventListener(ty, (e) => { if (e.pointerId === st.pid) st.dragging = false; });
    }
  }

  /** Pasa la brochita de a hasta b (px lógicos). */
  function brush(sc, a, b) {
    const st = sc.st;
    if (st.revealed) return;
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
    const R = 3.2;
    for (let s = 0; s <= steps; s++) {
      const cx = a[0] + ((b[0] - a[0]) * s) / steps;
      const cy = a[1] + ((b[1] - a[1]) * s) / steps;
      for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(PH - 1, Math.ceil(cy + R)); y++) {
        for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(PW - 1, Math.ceil(cx + R)); x++) {
          if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= R * R) st.dust[y * PW + x] = 1;
        }
      }
    }
    const tnow = now();
    if (tnow - st.lastSfx > 140) {
      st.lastSfx = tnow;
      play('dust');
    }
    afterDust(sc);
  }

  /** Alternativa accesible: cada toque espolvorea una franja del recuadro. */
  function dustStep(sc) {
    const st = sc.st;
    if (st.revealed) return;
    const band = Math.ceil(PBOX / DUST_BANDS);
    const y0 = POY + (st.steps % DUST_BANDS) * band;
    for (let y = y0; y < Math.min(POY + PBOX, y0 + band); y++) {
      for (let x = POX - 2; x < POX + PBOX + 2; x++) st.dust[y * PW + x] = 1;
    }
    st.steps++;
    play('dust');
    afterDust(sc);
    if (!st.revealed) sc.live.textContent = `${Math.min(100, Math.round((dustFraction(st) / REVEAL_AT) * 100))}%`;
  }

  function afterDust(sc) {
    const st = sc.st;
    const f = dustFraction(st);
    if (f >= REVEAL_AT && !st.revealed) {
      st.revealed = true;
      st.dragging = false;
      play('reveal');
      const pz = sc.cf.printPuzzle(st.surface);
      say(sc, pz.look);
      rerender(sc, `f-${pz.options[0]?.who}`);
    } else if (st.meter) {
      st.meter.style.width = `${Math.min(100, Math.round((f / REVEAL_AT) * 100))}%`;
      st.meter.parentElement?.setAttribute('aria-valuenow', String(Math.min(100, Math.round((f / REVEAL_AT) * 100))));
    }
    paintDust(sc);
  }

  function paintDust(sc) {
    const st = sc.st;
    const x = ctx(st.cv);
    if (!x?.createImageData) return;
    const img = x.createImageData(PW, PH);
    const d = img.data;
    const glass = st.surface === 'ventana';
    for (let y = 0; y < PH; y++) {
      for (let px = 0; px < PW; px++) {
        const i = y * PW + px;
        const inBox = px >= POX && px < POX + PBOX && y >= POY && y < POY + PBOX;
        const ink = inBox && st.mask[(y - POY) * PBOX + (px - POX)];
        let c;
        if (glass) c = (px - y + 64) % 17 < 2 ? [214, 236, 248] : [150, 192, 218];
        else c = y % 6 === 0 ? [122, 129, 148] : (px * 3 + y) % 11 === 0 ? [96, 101, 118] : [106, 112, 128];
        if (st.dust[i]) {
          if (ink) c = [42, 26, 46];
          else if ((px * 7 + y * 13) % 5 < 2) c = [226, 222, 236];
          else c = c.map((v) => Math.min(255, v + 34));
        } else if (st.revealed && ink) c = [58, 40, 64];
        d[i * 4] = c[0];
        d[i * 4 + 1] = c[1];
        d[i * 4 + 2] = c[2];
        d[i * 4 + 3] = 255;
      }
    }
    x.putImageData(img, 0, 0);
  }

  /** Ficha del sospechoso: mini dibujo procedural del patrón. */
  function fichaCanvas(pattern) {
    const n = 16;
    const cv = h('canvas', { class: 'es-pix es-ficha-pix', width: n, height: n, 'aria-hidden': 'true' });
    const x = ctx(cv);
    if (!x) return cv;
    x.fillStyle = '#ffffff';
    x.fillRect(0, 0, n, n);
    if (pattern === 'liso') {
      // Pata lisa de peluche: solo un contorno punteado, no deja huella.
      x.fillStyle = '#b9b3c9';
      for (let a = 0; a < 24; a += 2) {
        const r = (a / 24) * Math.PI * 2;
        x.fillRect(Math.round(7.5 + Math.cos(r) * 6), Math.round(7.5 + Math.sin(r) * 6), 1, 1);
      }
      return cv;
    }
    const m = patternMask(pattern, 14, 14);
    x.fillStyle = '#3b2244';
    for (let y = 0; y < 14; y++) for (let px = 0; px < 14; px++) if (m[y * 14 + px]) x.fillRect(px + 1, y + 1, 1, 1);
    return cv;
  }

  function doMatch(sc, who) {
    const st = sc.st;
    const r = sc.cf.matchPrint(st.surface, who);
    st.res = { who, ok: r.ok };
    if (r.ok) {
      say(sc, r.text);
      showNew(sc, r.unlocked);
      rerender(sc);
      focusEl(sc.closeBtn);
      return;
    }
    play('wrong');
    say(sc, r.text, true);
    rerender(sc, `f-${who}`);
    shake(sc.body.querySelector('.es-fichas'));
  }

  // ============================================================
  //  4. Caja fuerte
  // ============================================================
  function safe(cf, opts = {}) {
    if (!cf) { later0(opts?.onClose); return; }
    const sc = mount('safe', cf, opts, t('safe.title', 'CAJA FUERTE'), t('safe.prompt', 'Clave de 4 dígitos'));
    sc.st = { code: '', bad: false, res: null, disp: null };
    sc.draw = (b) => drawSafe(sc, b);
    sc.onKey = (e) => {
      if (sc.cf.solved?.safe) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        safeKey(sc, e.key);
        // Con los 4 dígitos, Enter debe abrir (y no volver a pulsar la tecla enfocada).
        if (sc.st.code.length === 4) refocus(sc, 'k-ok');
      }
      else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); safeKey(sc, 'del'); }
      else if ((e.key === 'Enter' || e.code === 'NumpadEnter') && !e.target?.closest?.('button')) { e.preventDefault(); safeKey(sc, 'ok'); }
    };
    rerender(sc);
    if (cf.solved?.safe) {
      say(sc, t('safe.already', ''));
      focusEl(sc.closeBtn);
    } else focusFirst(sc);
  }

  function drawSafe(sc, b) {
    const open = !!sc.cf.solved?.safe;
    const art = h('div', { class: `es-safeart${open ? ' es-open' : ''}` }, spriteCanvas(open ? S.safe?.open : S.safe?.closed, 'es-safe-pix', 28));
    if (open) {
      sc.st.disp = null;
      b.append(h('div', { class: 'es-safe' }, art, h('div', { class: 'es-safeinfo' },
        stamp(t('safe.openStamp', '¡ABIERTA!'), 'es-stamp-ok'),
        h('p', { class: 'es-lead', text: sc.st.res?.text || t('safe.already', '') }))));
      return;
    }
    sc.st.disp = h('div', { class: 'es-display', role: 'status', 'aria-live': 'polite' });
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'];
    const pad = h('div', { class: 'es-keypad', role: 'group', 'aria-label': t('safe.prompt', 'Clave de 4 dígitos') }, keys.map((k) => button({
      class: `es-key${k === 'ok' ? ' es-key-ok' : k === 'del' ? ' es-key-del' : ''}`, 'data-k': `k-${k}`,
      text: k === 'del' ? btnText('clear', 'BORRAR') : k === 'ok' ? btnText('enter', 'OK') : k,
      onclick: () => safeKey(sc, k),
    })));
    b.append(h('div', { class: 'es-safe' }, art, h('div', { class: 'es-safeinfo' },
      sc.st.disp, pad, h('p', { class: 'es-hint es-small', text: t('safe.hint', '') }))));
    updateDisplay(sc);
  }

  function updateDisplay(sc) {
    const { disp, code, bad } = sc.st;
    if (!disp) return;
    disp.classList.toggle('es-bad', !!bad);
    disp.replaceChildren(
      ...Array.from({ length: 4 }, (_, i) => h('span', { class: 'es-digit', 'aria-hidden': 'true', text: code[i] || '_' })),
      h('span', { class: 'es-sr', text: `${t('safe.prompt', 'Clave')}: ${code.split('').join(' ') || '—'} (${code.length}/4)` }));
  }

  function safeKey(sc, k) {
    const st = sc.st;
    if (sc.cf.solved?.safe) return;
    play('keypad');
    if (st.bad) { st.bad = false; st.code = ''; }
    if (k === 'del') st.code = st.code.slice(0, -1);
    else if (k === 'ok') {
      if (st.code.length < 4) {
        say(sc, t('safe.prompt', 'Clave de 4 dígitos'), true);
        shake(st.disp);
        return;
      }
      const r = sc.cf.openSafe(st.code);
      st.res = r;
      if (r.ok) {
        play('unlock');
        say(sc, r.text);
        rerender(sc);
        focusEl(sc.closeBtn);
        return;
      }
      play('wrong');
      st.bad = true;
      say(sc, r.text, true);
      updateDisplay(sc);
      shake(st.disp);
      later(sc, () => {
        if (!st.bad) return;
        st.bad = false;
        st.code = '';
        updateDisplay(sc);
      }, 900);
      return;
    } else if (st.code.length < 4) st.code += k;
    say(sc, '');
    updateDisplay(sc);
  }

  // ============================================================
  //  5. Puerta: «¿quién miente?»
  // ============================================================
  function door(cf, opts = {}) {
    const pz = cf?.doorPuzzle?.();
    if (!pz) { later0(opts?.onClose); return; }
    const sc = mount('door', cf, opts, pz.title, t('door.locked', ''));
    sc.draw = (b) => drawDoor(sc, b);
    rerender(sc);
    if (pz.solved) {
      say(sc, t('door.open', ''));
      focusEl(sc.closeBtn);
    } else focusFirst(sc);
  }

  function drawDoor(sc, b) {
    const pz = sc.cf.doorPuzzle();
    const qid = `es-door-${seq}`;
    b.append(h('div', { class: 'es-door' },
      h('p', { class: 'es-question', id: qid, text: pz.question }),
      h('ul', { class: 'es-claims' }, pz.statements.map((s) => h('li', { class: 'es-claim' },
        portraitCanvas(s.who, 'es-claim-pix'),
        h('b', { text: s.name || nameOf(s.who) }),
        h('q', { text: s.text })))),
      h('div', { class: 'es-options es-who-row', role: 'group', 'aria-labelledby': qid }, pz.options.map((who) => button({
        class: `btn es-who${pz.solved && doorSolutions().includes(who) ? ' es-ok' : ''}`, 'data-k': `who-${who}`, disabled: pz.solved,
        text: pz.statements.find((s) => s.who === who)?.name || nameOf(who),
        onclick: () => doDoor(sc, who),
      }))),
      pz.solved ? stamp(t('door.stamp', '¡ABIERTA!'), 'es-stamp-ok') : null));
  }

  async function doDoor(sc, who) {
    play('click');
    say(sc, '');
    showNew(sc, []);
    const r = sc.cf.solveDoor(who);
    if (!r.ok) {
      play('wrong');
      shake(sc.body.querySelector('.es-who-row'));
    }
    await talk(sc, r.lines);
    if (!sc.alive) return;
    if (r.ok) {
      play('unlock');
      say(sc, t('door.open', ''));
      showNew(sc, r.unlocked);
      rerender(sc);
      focusEl(sc.closeBtn);
      return;
    }
    rerender(sc, `who-${who}`);
  }

  // ============================================================
  //  6. Juicio (audiencia)
  // ============================================================
  function trial(cf, opts = {}) {
    if (!cf) { later0(opts?.onClose); return; }
    const s = cf.startTrial?.();
    const sc = mount('trial', cf, opts, t('trial.title', 'AUDIENCIA'), '');
    sc.onSpeaker = (who) => {
      for (const el of sc.body.querySelectorAll('.es-seat')) el.classList.toggle('es-speaking', el.dataset.who === who);
    };
    if (!s) {
      sc.st = { step: null };
      sc.draw = (b) => b.append(courtroom(sc));
      rerender(sc);
      focusEl(sc.closeBtn);
      talk(sc, linesAt('trial.locked', [['tiana', 'Todavía no hay audiencia.']])).then(() => closeScene(sc, true));
      return;
    }
    sc.st = { step: s, inadmissible: false };
    sc.draw = (b) => drawTrial(sc, b);
    rerender(sc);
    focusEl(sc.closeBtn);
    (async () => {
      if (s.kind === 'verdict') {
        // Ya se ganó antes: el veredicto y a la camita.
        await winTrial(sc, s.lines);
        return;
      }
      await talk(sc, s.intro);
      if (!sc.alive) return;
      await announceStep(sc);
    })();
  }

  function seat(who, role, sprite) {
    const name = nameOf(who);
    return h('div', { class: `es-seat es-seat-${who}`, 'data-who': who },
      portraitCanvas(sprite || who, 'es-seat-pix'),
      h('span', { class: 'es-role' }, h('i', { text: role }), h('b', { text: name })));
  }

  /** Sala de audiencias: estrado con la jueza, jurado, defensa, acusada y fiscalía. */
  function courtroom() {
    const r = (k, f) => t(`trial.roles.${k}`, f);
    const roles = [['tiana', r('tiana', 'Jueza')], ['chif', r('chif', 'Defensa')], ['carino', r('carino', 'Jurado')], ['arya', r('arya', 'Acusada')], ['her', r('her', 'Fiscalía')]];
    return h('div', { class: 'es-court', role: 'img', 'aria-label': roles.map(([w, role]) => `${role}: ${nameOf(w)}`).join(', ') },
      h('div', { class: 'es-wall', 'aria-hidden': 'true' }),
      h('div', { class: 'es-jury' }, seat('carino', roles[2][1])),
      h('div', { class: 'es-bench' }, seat('tiana', roles[0][1], 'judge'), spriteCanvas(S.gavel, 'es-gavel', 14)),
      h('div', { class: 'es-desk es-desk-def' }, seat('chif', roles[1][1])),
      h('div', { class: 'es-dock' }, seat('arya', roles[3][1])),
      h('div', { class: 'es-desk es-desk-fis' }, seat('her', roles[4][1])));
  }

  function drawTrial(sc, b) {
    const step = sc.st.step;
    const total = step?.total || 1;
    const done = step?.kind === 'verdict' ? total : step?.i || 0;
    const prog = h('div', {
      class: 'es-progress', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': String(total), 'aria-valuenow': String(done),
      'aria-label': `${t('trial.title', 'AUDIENCIA')} ${done}/${total}`,
    }, h('span', { class: 'es-progress-bar', style: `width:${Math.round((done / total) * 100)}%` }), h('span', { class: 'es-progress-txt', text: `${done}/${total}` }));
    const panel = h('div', { class: 'es-step' });
    if (step?.kind === 'objection') {
      panel.append(
        h('div', { class: 'es-say' }, portraitCanvas(step.speaker, 'es-mini'),
          h('div', {}, h('b', { class: 'es-shout', text: step.shout }), h('q', { text: step.text }))),
        h('div', { class: 'es-actions' },
          button({ class: 'btn alt es-present', 'data-k': 'present', text: btnText('present', 'PRESENTAR'), onclick: () => openPicker(sc, { title: t('trial.pick', t('interro.pick', 'Escoge una carta')), trial: true, onPick: (id) => doTrialCard(sc, id) }) }),
          sc.st.inadmissible ? stamp(t('trial.inadmissibleStamp', '¡INADMISIBLE!'), 'es-stamp-bad') : null));
    } else if (step?.kind === 'where') {
      const qid = `es-where-${seq}`;
      panel.append(
        h('div', { class: 'es-say' }, portraitCanvas('judge', 'es-mini'), h('q', { id: qid, text: step.text })),
        h('div', { class: 'es-options', role: 'group', 'aria-labelledby': qid }, (step.options || []).map((o) => button({
          class: 'btn small es-opt', 'data-k': `where-${o.id}`, text: o.text, onclick: () => doWhere(sc, o.id),
        }))));
    } else if (step?.kind === 'verdict') {
      panel.append(h('div', { class: 'es-warrant' }, spriteCanvas(S.gavel, 'es-mini', 14), h('p', { text: step.text || t('trial.warrant', '') })));
    }
    b.append(prog, courtroom(sc), panel);
  }

  async function announceStep(sc) {
    if (!sc.alive) return;
    const step = sc.cf.trialStep();
    sc.st.step = step;
    sc.st.inadmissible = false;
    rerender(sc);
    if (!step) return;
    if (step.kind === 'verdict') return winTrial(sc, step.lines);
    if (step.kind === 'objection') {
      await banner(sc, step.shout || t('trial.shout', '¡PROTESTO!'), ['objection']);
      if (!sc.alive) return;
    }
    await talk(sc, [[step.speaker, step.text]]);
    if (!sc.alive) return;
    rerender(sc, step.kind === 'objection' ? 'present' : `where-${step.options?.[0]?.id}`);
  }

  async function doTrialCard(sc, cardId) {
    play('present');
    say(sc, '');
    sc.st.inadmissible = false;
    const r = sc.cf.answerTrial(cardId);
    if (r.ok) play('reveal');
    else if (r.custody === false) {
      play('gavel');
      sc.st.inadmissible = true;
      say(sc, t('custody.noChain', 'Prueba sin cadena de custodia: inadmisible'), true);
      rerender(sc);
    } else {
      play('wrong');
      shake(sc.body.querySelector('.es-step'));
    }
    await talk(sc, r.lines);
    if (!sc.alive) return;
    if (r.done) return winTrial(sc, r.lines, true);
    if (r.ok) return announceStep(sc);
    rerender(sc, 'present');
  }

  async function doWhere(sc, id) {
    play('click');
    say(sc, '');
    const r = sc.cf.answerTrial(id);
    if (r.done) return winTrial(sc, r.lines);
    play('wrong');
    shake(sc.body.querySelector('.es-step .es-options'));
    await talk(sc, r.lines);
    if (!sc.alive) return;
    rerender(sc, `where-${id}`);
  }

  /** Veredicto: mazo, diálogo final (con la orden de allanamiento) y onWon. */
  async function winTrial(sc, lines, alreadyTalked = false) {
    if (!sc.alive) return;
    sc.won = true;
    sc.st.step = sc.cf.trialStep() || sc.st.step;
    sc.st.inadmissible = false;
    rerender(sc);
    play('gavel');
    const warrant = t('trial.warrant', '');
    const script = alreadyTalked ? [] : [...(lines || [])];
    if (warrant) script.push(['tiana', warrant]);
    await talk(sc, script);
    if (!sc.alive) return;
    play('celebrate');
    finishWon(sc);
  }

  // ---------- API ----------
  return {
    interrogate,
    lab,
    prints,
    safe,
    door,
    trial,
    close() {
      if (cur) closeScene(cur, true);
    },
    isOpen: () => !!cur,
  };
}

// ============================================================
//  Huellas procedurales (máscara 0/1 de W x H) según el patrón de la ficha.
// ============================================================
function patternMask(pattern, W, H) {
  const m = new Uint8Array(W * H);
  const seg = (u, v, ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const k = Math.max(0, Math.min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(u - ax - k * dx, v - ay - k * dy);
  };
  const ell = (u, v, cx, cy, rx, ry) => ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const u = ((x + 0.5) / W) * 2 - 1;
      const v = ((y + 0.5) / H) * 2 - 1;
      const dot = (x + y) % 2 === 0;
      let on = false;
      if (pattern === 'cocker') {
        // Cuatro almohadillas redonditas y una grande.
        on = ell(u, v, 0, 0.4, 0.52, 0.4) <= 1 || [[-0.66, -0.2], [-0.24, -0.62], [0.24, -0.62], [0.66, -0.2]].some(([cx, cy]) => ell(u, v, cx, cy, 0.2, 0.24) <= 1);
      } else if (pattern === 'aleta') {
        // Aleta palmeada de tres deditos: ancha arriba, angosta en el talón.
        const top = -0.8;
        const bot = 0.88;
        if (v >= top && v <= bot) {
          const half = 0.9 - ((v - top) / (bot - top)) * 0.7;
          const inside = Math.abs(u) <= half;
          const toe = [[-0.8, -0.78], [0, -0.92], [0.8, -0.78]].some(([tx, ty]) => seg(u, v, 0, 0.82, tx, ty) < 0.11);
          on = inside && (toe || Math.abs(u) > half - 0.14 || v < top + 0.12 || dot);
        }
      } else if (pattern === 'garras') {
        // Garritas finas y curvas + almohadilla.
        on = [-0.62, -0.21, 0.21, 0.62].some((cx) => seg(u, v, cx - 0.1, -0.9, cx + 0.08, -0.3) < 0.08) ||
          (ell(u, v, 0, 0.45, 0.58, 0.36) <= 1 && (dot || ell(u, v, 0, 0.45, 0.58, 0.36) > 0.55));
      } else if (pattern === 'pezuna') {
        // Pezuñita partida en dos.
        const e = ell(u, v, 0, 0.05, 0.74, 0.88);
        on = e <= 1 && Math.abs(u) > 0.1 && (e > 0.6 || dot);
      } else if (pattern === 'humana') {
        // Espirales de huella dactilar.
        const e = Math.sqrt(ell(u, v, 0, 0, 0.62, 0.9));
        on = e <= 1 && Math.floor(e * 8) % 2 === 0;
      }
      // 'liso': pata de peluche sin huella.
      m[y * W + x] = on ? 1 : 0;
    }
  }
  return m;
}
