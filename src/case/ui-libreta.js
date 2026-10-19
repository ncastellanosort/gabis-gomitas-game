// ============================================================
//  El asesinato de Pipu · Libreta de la detective (interfaz DOM)
//  Pestañas: Evidencias, Testimonios, Notas, Foto, Línea de tiempo, Tablero.
//  Toda la lógica vive en CaseFile (src/case/caso.js); aquí solo se pinta y
//  se llaman sus métodos. Textos: CONFIG.texts.pipu (parámetro `texts`).
//  Clases CSS con prefijo `lb-` (case-libreta.css). Diseño: .kiro/caso-pipu/DISENO.md §4.4
// ============================================================

import { caesar, EVIDENCE_IDS, TIMELINE } from './caso.js';

const TABS = ['evidencias', 'testimonios', 'notas', 'foto', 'linea', 'tablero'];
const TAB_FALLBACK = { evidencias: 'Evidencias', testimonios: 'Testimonios', notas: 'Notas', foto: 'Foto', linea: 'Línea de tiempo', tablero: 'Tablero' };
// Foto revuelta al empezar (determinista y distinta de la solución: pieza i en i, rot 0).
const PHOTO_START = [{ piece: 3, rot: 1 }, { piece: 0, rot: 2 }, { piece: 1, rot: 0 }, { piece: 2, rot: 3 }];
const TIMELINE_LEN = TIMELINE.length;

/**
 * @param {{ root: HTMLElement, sprites: object, sfx: (name: string) => void, texts: object }} deps
 * @returns {{ open(caseFile, opts?): void, close(): void, isOpen(): boolean, refresh(): void }}
 */
export function createLibreta({ root, sprites, sfx, texts } = {}) {
  const doc = root?.ownerDocument || globalThis.document;
  const S = sprites || {};
  const TX = texts && typeof texts === 'object' ? texts : {};

  // ---------- Utilidades ----------
  const play = (name) => {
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

  function ctx(cv) {
    try { return cv.getContext?.('2d') || null; } catch { return null; }
  }
  /** Canvas cuadrado con el sprite centrado (escalado luego por CSS, pixelado). */
  function spriteCanvas(sp, cls = '', size) {
    const n = size || Math.max(sp?.w || 12, sp?.h || 12);
    const cv = h('canvas', { class: `lb-pix ${cls}`.trim(), width: n, height: n, 'aria-hidden': 'true' });
    const x = ctx(cv);
    if (x && sp?.c) {
      x.imageSmoothingEnabled = false;
      x.drawImage(sp.c, (n - sp.w) >> 1, (n - sp.h) >> 1);
    }
    return cv;
  }
  function charCanvas(key) {
    if (key === 'nico') {
      // Como en la libreta vieja: cabeza de mi bobio y su carita feliz.
      const cv = h('canvas', { class: 'lb-pix lb-portrait', width: 18, height: 18, 'aria-hidden': 'true' });
      const x = ctx(cv);
      if (x && S.him?.head?.c) {
        x.drawImage(S.him.head.c, 1, 4);
        if (S.him.faces?.happy?.c) x.drawImage(S.him.faces.happy.c, 5, 9);
      }
      return cv;
    }
    const sp = key === 'arya' ? S.arya?.sit : key === 'pipu' ? S.pipu?.awake : S[key]?.c ? S[key] : null;
    return spriteCanvas(sp || S.cardIcons?.testimony, 'lb-portrait');
  }
  function cardCanvas(card) {
    const ic = card?.icon || {};
    if (ic.sprite === 'char') return charCanvas(ic.key);
    if (card?.type === 'fact') return spriteCanvas(S.cardIcons?.fact, 'lb-cardicon');
    return spriteCanvas(S.clues?.[ic.key] || S.cardIcons?.[card?.type] || S.cardIcons?.evidence, 'lb-cardicon');
  }
  function placaEl(n) {
    const label = t('custody.placa', '#{n}', { n });
    const sp = S.placas?.[n];
    if (!sp) return h('span', { class: 'lb-placa lb-placa-txt', text: label });
    const wrap = h('span', { class: 'lb-placa' }, spriteCanvas(sp, 'lb-placa-pix', Math.max(sp.w, sp.h)), h('span', { class: 'lb-sr', text: label }));
    return wrap;
  }

  // ---------- Estado de la interfaz ----------
  let cf = null;
  let lastCase = null;
  let opts = {};
  let tab = 'evidencias';
  let isOpenFlag = false;
  let returnFocus = null;
  let ui = freshUi();

  function freshUi() {
    return {
      msg: '', msgBad: false,
      cesar: 0, unflip: false, acro: '', noteRes: [null, null, null],
      photo: PHOTO_START.map((o) => ({ ...o })), photoSel: -1,
      tl: [], tlBad: [],
      theoryBad: new Set(), shake: false, picker: null,
    };
  }

  // ---------- DOM fijo ----------
  let el = null;
  let book, tabsBox, panel, msgEl, trialBtn, pickerLayer, closeBtn, titleEl;
  const tabBtns = {};

  function build() {
    titleEl = h('h2', { class: 'lb-title', id: 'lb-title', text: t('libreta.title', t('notesTitle', 'LIBRETA')) });
    closeBtn = button({ class: 'btn small alt lb-close', 'data-k': 'close', text: btnText('close', t('close', 'CERRAR')), onclick: () => close() });
    tabsBox = h('div', { class: 'lb-tabs scrolly', role: 'tablist', 'aria-label': t('libreta.title', 'Libreta') });
    for (const id of TABS) {
      const b = button({
        class: 'lb-tab', role: 'tab', id: `lb-tab-${id}`, 'aria-controls': 'lb-panel', 'data-tab': id, 'data-k': `tab-${id}`,
        text: t(`tabs.${id}`, TAB_FALLBACK[id]),
        onclick: () => selectTab(id),
      });
      tabBtns[id] = b;
      tabsBox.append(b);
    }
    tabsBox.addEventListener('keydown', onTabsKey);
    panel = h('div', { class: 'lb-panel scrolly', id: 'lb-panel', role: 'tabpanel', tabindex: '0' });
    msgEl = h('p', { class: 'lb-msg', role: 'status', 'aria-live': 'polite' });
    trialBtn = button({ class: 'btn big lb-trial', 'data-k': 'trial', text: btnText('requestTrial', 'SOLICITAR AUDIENCIA'), onclick: requestTrial, hidden: true });
    pickerLayer = h('div', { class: 'lb-picker-layer', hidden: true });
    book = h('div', { class: 'panel lb-book' },
      h('div', { class: 'lb-spiral', 'aria-hidden': 'true' }),
      h('div', { class: 'lb-top' },
        h('span', { class: 'lb-tape', 'aria-hidden': 'true', text: t('libreta.tape', 'EVIDENCIA') }),
        titleEl, tabsBox, closeBtn),
      panel,
      h('div', { class: 'lb-foot' }, msgEl, trialBtn),
      pickerLayer,
    );
    el = h('section', { class: 'screen dim lb-screen', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lb-title', hidden: true }, book);
    el.addEventListener('keydown', onKey);
    doc.addEventListener('keydown', onLostKey);
    // Tocar fuera de la libreta no hace nada (para no cerrar sin querer en el teléfono).
    (root || doc.body).append(el);
  }

  /** Si el foco se perdió (quedó en <body>, p. ej. tras tocar un texto), Escape y Tab siguen funcionando. */
  function onLostKey(e) {
    if (!isOpenFlag || !el) return;
    const tgt = e.target;
    if (tgt && tgt !== doc.body && tgt !== doc.documentElement && tgt !== doc) return;
    if (e.key === 'Escape' || e.key === 'Tab') onKey(e);
  }

  // ---------- Teclado y foco ----------
  function focusables(scope) {
    return [...scope.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
      .filter((x) => x.getAttribute('tabindex') !== '-1' && !x.disabled && !x.closest('[hidden]'));
  }

  function onKey(e) {
    const typing = e.target?.matches?.('input, textarea');
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (ui.picker) closePicker();
      else if (tab === 'foto' && ui.photoSel >= 0) deselect();
      else close();
      return;
    }
    if (e.key === 'Tab') {
      const scope = ui.picker ? pickerLayer : el;
      const f = focusables(scope);
      if (!f.length) { e.preventDefault(); return; }
      const a = doc.activeElement;
      const i = f.indexOf(a);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === -1 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
    }
    // L (libreta) y M (silencio) siguen llegando al juego, salvo si está escribiendo.
    // El resto (flechas, espacio, E, P...) no debe mover a la detective ni pausar.
    if (!typing && (e.code === 'KeyL' || e.code === 'KeyM')) return;
    e.stopPropagation();
  }

  function onTabsKey(e) {
    const i = TABS.indexOf(tab);
    let j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') j = (i - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = TABS.length - 1;
    if (j < 0) return;
    e.preventDefault();
    selectTab(TABS[j]);
    tabBtns[TABS[j]].focus();
  }

  function selectTab(id) {
    if (!TABS.includes(id)) return;
    if (id !== tab) {
      tab = id;
      ui.msg = '';
      ui.picker = null;
      play('page');
      panel.scrollTop = 0;
    }
    render(`tab-${id}`);
  }

  function say(text, bad = false) {
    ui.msg = text || '';
    ui.msgBad = bad;
    ui.msgFresh = true;
  }

  // ---------- Render ----------
  function render(focusK) {
    if (!el || !cf) return;
    const active = doc.activeElement;
    const prevK = focusK || (el.contains(active) ? active?.closest?.('[data-k]')?.dataset.k : null);
    const keepScroll = panel.scrollTop;

    for (const id of TABS) {
      const on = id === tab;
      tabBtns[id].setAttribute('aria-selected', on ? 'true' : 'false');
      tabBtns[id].tabIndex = on ? 0 : -1;
      tabBtns[id].classList.toggle('lb-on', on);
    }
    panel.setAttribute('aria-labelledby', `lb-tab-${tab}`);
    panel.className = `lb-panel scrolly lb-panel-${tab}`;
    panel.textContent = '';
    try {
      ({ evidencias: renderEvidence, testimonios: renderTestimony, notas: renderNotes, foto: renderPhoto, linea: renderTimeline, tablero: renderBoard })[tab](panel);
    } catch (err) {
      // Nunca dejar la libreta rota: se ve el error en consola y sigue cerrable.
      console.error('[libreta]', err);
    }
    panel.scrollTop = keepScroll;

    msgEl.textContent = ui.msg;
    msgEl.classList.toggle('lb-bad', !!ui.msgBad);
    msgEl.classList.remove('lb-shake');
    if (ui.msgFresh && ui.msgBad && ui.msg) {
      void msgEl.offsetWidth; // reinicia la animación
      msgEl.classList.add('lb-shake');
    }
    ui.msgFresh = false;
    trialBtn.hidden = !(cf.canRequestTrial && !cf.solved?.trial);

    renderPicker();
    ui.shake = false;
    ui.unflip = false;

    const target = prevK ? el.querySelector(`[data-k="${cssEscape(prevK)}"]`) : null;
    if (target && target !== doc.activeElement) target.focus({ preventScroll: true });
    // Si el botón enfocado desapareció al repintar, el foco no se escapa al <body>.
    else if (!target && isOpenFlag && !el.contains(doc.activeElement)) panel.focus({ preventScroll: true });
  }

  function cssEscape(s) {
    return String(s).replace(/["\\]/g, '\\$&');
  }

  // ---------- Evidencias ----------
  function seal(state) {
    return h('span', { class: `lb-seal lb-seal-${state}`, text: t(`custody.states.${state}`, state) });
  }

  function renderEvidence(p) {
    const pr = cf.progress();
    p.append(h('p', { class: 'lb-progress', text: t('libreta.progress', '{found}/{total} · {analyzed}/{labTotal}', pr) }));
    const cards = cf.cards().filter((c) => c.type === 'evidence');
    const byId = new Map(cards.map((c) => [c.id === 'foto-pedazo' ? 'foto' : c.id, c]));
    if (!cards.length) p.append(h('p', { class: 'lb-empty', text: t('libreta.emptyEvidence', '') }));
    const ul = h('ul', { class: 'lb-grid lb-evlist' });
    for (const id of EVIDENCE_IDS) {
      const c = byId.get(id);
      if (!c) {
        ul.append(h('li', { class: 'lb-item lb-ghost' },
          h('div', { class: 'lb-art' }, spriteCanvas(S.clueGhost?.[id] || S.cardIcons?.evidence, 'lb-cardicon')),
          h('div', { class: 'lb-body' },
            h('b', { text: t('unknownClue', '???') }),
            h('span', { class: 'lb-text', text: t('unknownNote', t('libreta.locked', '')) }))));
        continue;
      }
      const custody = c.custody || 'bagged';
      ul.append(h('li', { class: `lb-item lb-ev lb-c-${custody}` },
        h('div', { class: 'lb-art' }, cardCanvas(c), c.placa != null ? placaEl(c.placa) : null),
        h('div', { class: 'lb-body' },
          h('b', { text: c.name }),
          h('span', { class: 'lb-text', text: c.text }),
          seal(custody))));
    }
    p.append(ul);
  }

  // ---------- Testimonios y hechos ----------
  function renderTestimony(p) {
    const cards = cf.cards().filter((c) => c.type === 'testimony' || c.type === 'fact');
    if (!cards.length) {
      p.append(h('p', { class: 'lb-empty', text: t('libreta.emptyTestimony', '') }));
      return;
    }
    const ul = h('ul', { class: 'lb-grid lb-tlist' });
    for (const c of cards) {
      ul.append(h('li', { class: `lb-item lb-${c.type}` },
        h('div', { class: 'lb-art' }, cardCanvas(c)),
        h('div', { class: 'lb-body' },
          h('b', { text: c.name }),
          h('span', { class: 'lb-text', text: c.text }))));
    }
    p.append(ul);
  }

  // ---------- Notas cifradas ----------
  function renderNotes(p) {
    const box = h('div', { class: 'lb-notes' });
    for (let i = 0; i < 3; i++) {
      const pz = cf.notePuzzle(i);
      if (!pz) continue;
      const art = h('article', { class: `lb-note lb-note-${pz.type}`, 'aria-labelledby': `lb-note-t${i}` },
        h('h3', { class: 'lb-note-title', id: `lb-note-t${i}`, text: pz.title }));
      if (pz.locked) {
        art.classList.add('lb-locked');
        art.append(h('p', { class: 'lb-text', text: t('libreta.noteLocked', pz.hint || '') }));
      } else if (pz.blank) {
        art.classList.add('lb-blank');
        art.append(h('div', { class: 'lb-blankpaper', 'aria-hidden': 'true' }), h('p', { class: 'lb-text', text: pz.hint || t('uv.blankNote', '') }));
      } else if (pz.type === 'cesar') noteCesar(art, pz);
      else if (pz.type === 'espejo') noteMirror(art, pz);
      else noteAcrostic(art, pz);
      const res = ui.noteRes[i];
      if (pz.solved || res) {
        art.append(h('p', { class: `lb-result ${res && !res.ok ? 'lb-bad' : 'lb-ok'}`, text: res ? res.text : t(`notes.${i}.solved`, '') }));
      }
      if (pz.solved) art.classList.add('lb-solved');
      box.append(art);
    }
    p.append(box);
  }

  function solveNote(i, answer) {
    const r = cf.solveNote(i, answer);
    ui.noteRes[i] = { ok: !!r?.ok, text: r?.text || '' };
    say(r?.text || '', !r?.ok);
    play(r?.ok ? 'reveal' : 'wrong');
    return r;
  }

  function noteCesar(art, pz) {
    if (pz.solved) {
      art.append(h('p', { class: 'lb-cipher lb-plain', text: pz.plain || caesar(pz.cipher, -3) }));
      return;
    }
    const n = ((ui.cesar % 26) + 26) % 26;
    const live = h('p', { class: 'lb-cipher lb-live', 'aria-live': 'polite', text: caesar(pz.cipher, -n) });
    const step = (d) => () => {
      ui.cesar = (((ui.cesar + d) % 26) + 26) % 26;
      play('click');
      render();
    };
    art.append(
      h('p', { class: 'lb-cipher lb-orig', text: pz.cipher }),
      h('div', { class: 'lb-wheel-row' },
        button({ class: 'btn small alt lb-step', 'data-k': 'cesar-minus', 'aria-label': t('notes.0.minus', 'Girar la ruedita hacia atrás'), text: '−', onclick: step(-1) }),
        h('div', { class: 'lb-wheel', style: `--turn:${n}`, 'aria-hidden': 'true' },
          h('span', { class: 'lb-wheel-a', text: 'A' }), h('span', { class: 'lb-wheel-arrow', text: '→' }), h('span', { class: 'lb-wheel-b', text: caesar('A', -n) })),
        h('output', { class: 'lb-wheel-n', text: String(n) }),
        button({ class: 'btn small alt lb-step', 'data-k': 'cesar-plus', 'aria-label': t('notes.0.plus', 'Girar la ruedita hacia adelante'), text: '+', onclick: step(1) })),
      live,
      h('p', { class: 'lb-hint', text: pz.hint }),
      button({ class: 'btn small', 'data-k': 'cesar-check', text: btnText('check', 'COMPROBAR'), onclick: () => { solveNote(0, n); render(); } }),
    );
  }

  function noteMirror(art, pz) {
    if (pz.solved) {
      art.append(h('p', { class: `lb-cipher lb-plain ${ui.unflip ? 'lb-unflip' : ''}`.trim(), text: pz.plain || [...pz.cipher].reverse().join('') }));
      return;
    }
    art.append(
      h('p', { class: 'lb-cipher lb-mirror', text: pz.cipher }),
      h('p', { class: 'lb-hint', text: pz.hint }),
      button({
        class: 'btn small', 'data-k': 'mirror-flip', text: btnText('flip', 'VOLTEAR'),
        onclick: () => {
          const r = solveNote(1, true);
          ui.unflip = !!r?.ok;
          render(r?.ok ? 'tab-notas' : undefined);
        },
      }),
    );
  }

  function noteAcrostic(art, pz) {
    const lines = Array.isArray(pz.lines) ? pz.lines : String(pz.cipher || '').split('\n');
    const list = h('div', { class: 'lb-acro', tabindex: '0', 'aria-label': pz.title });
    for (const line of lines) {
      const s = String(line);
      list.append(h('p', { class: 'lb-acro-line' }, h('span', { class: 'lb-ini', text: s.slice(0, 1) }), s.slice(1)));
    }
    art.append(list);
    if (pz.solved) return;
    const input = h('input', {
      class: 'lb-input', type: 'text', 'data-k': 'acro-input', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false',
      maxlength: String((pz.length || 6) + 6), placeholder: t('notes.2.placeholder', ''), 'aria-label': t('notes.2.placeholder', pz.title),
    });
    input.value = ui.acro;
    input.addEventListener('input', () => { ui.acro = input.value; });
    const form = h('form', { class: 'lb-acro-form', onsubmit: (e) => { e.preventDefault(); ui.acro = input.value; solveNote(2, ui.acro); render('acro-input'); } },
      input,
      h('button', { type: 'submit', class: 'btn small', 'data-k': 'acro-check', text: btnText('check', 'COMPROBAR') }));
    art.append(h('p', { class: 'lb-hint', text: pz.hint }), form);
  }

  // ---------- Foto rota ----------
  function pieceCanvas(piece) {
    const ph = S.photo;
    const pw = ph ? Math.floor(ph.w / 2) : 12;
    const phh = ph ? Math.floor(ph.h / 2) : 10;
    const cv = h('canvas', { class: 'lb-pix lb-piece-pix', width: pw, height: phh, 'aria-hidden': 'true' });
    const x = ctx(cv);
    if (x && ph?.c) {
      x.imageSmoothingEnabled = false;
      x.drawImage(ph.c, (piece % 2) * pw, Math.floor(piece / 2) * phh, pw, phh, 0, 0, pw, phh);
    }
    return cv;
  }

  function renderPhoto(p) {
    const photo = cf.photo || { pieces: [], solved: false };
    if (photo.solved) {
      const ph = S.photo;
      const cv = h('canvas', { class: 'lb-pix lb-photo-full', width: ph?.w || 24, height: ph?.h || 20, 'aria-hidden': 'true' });
      const x = ctx(cv);
      if (x && ph?.c) x.drawImage(ph.c, 0, 0);
      p.append(h('div', { class: 'lb-photo lb-solved' },
        h('div', { class: 'lb-photo-frame' }, cv, h('span', { class: 'lb-stamp', 'aria-hidden': 'true', text: '✔' })),
        h('div', { class: 'lb-photo-side' },
          h('b', { class: 'lb-name', text: t('photo.card.name', '') }),
          h('p', { class: 'lb-text', text: t('photo.card.text', '') }))));
      return;
    }
    const have = photo.pieces.filter(Boolean).length;
    const grid = h('div', { class: 'lb-puzzle', role: 'group', 'aria-label': t('photo.title', 'FOTO') });
    ui.photo.forEach((o, pos) => {
      const found = !!photo.pieces[o.piece];
      const sel = ui.photoSel === pos;
      const label = t('photo.pieceLabel', 'Casilla {pos} de 4, girada {deg}°', { pos: pos + 1, deg: o.rot * 90 }) +
        (found ? '' : ` · ${t('libreta.locked', 'Sin encontrar')}`) + (sel ? ` · ${t('photo.selected', 'escogida')}` : '');
      grid.append(button({
        class: `lb-cell ${found ? '' : 'lb-missing'} ${sel ? 'lb-sel' : ''} ${o.rot % 2 ? 'lb-odd' : ''}`.replace(/\s+/g, ' ').trim(),
        'data-k': `cell-${pos}`, 'aria-pressed': sel ? 'true' : 'false', 'aria-label': label,
        style: `--rot:${o.rot * 90}deg`,
        onclick: () => tapCell(pos),
      }, found ? pieceCanvas(o.piece) : h('span', { class: 'lb-q', 'aria-hidden': 'true', text: '?' })));
    });
    const side = h('div', { class: 'lb-photo-side' },
      h('p', { class: 'lb-hint', text: t('photo.hint', '') }),
      have < 4 ? h('p', { class: 'lb-warn', text: t('photo.needPieces', '{n}/4', { n: have }) }) : null,
      h('div', { class: 'lb-row' },
        button({ class: 'btn small alt', 'data-k': 'photo-rot', text: btnText('rotate', 'GIRAR'), 'aria-disabled': ui.photoSel < 0 ? 'true' : null, onclick: () => rotateSel() }),
        ui.photoSel >= 0 ? button({ class: 'btn small alt', 'data-k': 'photo-cancel', text: btnText('cancel', 'CANCELAR'), onclick: () => deselect() }) : null,
        button({ class: 'btn small', 'data-k': 'photo-check', text: btnText('check', 'COMPROBAR'), onclick: checkPhoto })));
    p.append(h('div', { class: 'lb-photo' }, grid, side));
  }

  function tapCell(pos) {
    if (ui.photoSel < 0) ui.photoSel = pos;
    else if (ui.photoSel === pos) { rotateSel(); return; }
    else {
      const a = ui.photoSel;
      [ui.photo[a], ui.photo[pos]] = [ui.photo[pos], ui.photo[a]];
      ui.photoSel = -1;
    }
    play('click');
    render();
  }

  function deselect() {
    const pos = ui.photoSel;
    ui.photoSel = -1;
    play('click');
    render(pos >= 0 ? `cell-${pos}` : undefined);
  }

  function rotateSel() {
    if (ui.photoSel < 0) return;
    const o = ui.photo[ui.photoSel];
    o.rot = (o.rot + 1) % 4;
    play('click');
    render();
  }

  function checkPhoto() {
    const r = cf.photoSolve(ui.photo.map((o) => ({ piece: o.piece, rot: o.rot })));
    say(r?.text || '', !r?.ok);
    if (r?.ok) { ui.photoSel = -1; play('celebrate'); render('tab-foto'); }
    else { play('wrong'); render(); }
  }

  // ---------- Línea de tiempo ----------
  function syncTimeline() {
    const avail = cf.timelineCards() || [];
    const ids = avail.map((c) => c.id);
    if (cf.solved?.timeline) ui.tl = TIMELINE.filter((id) => ids.includes(id));
    else {
      ui.tl = ui.tl.filter((id) => ids.includes(id));
      for (const id of ids) if (!ui.tl.includes(id)) ui.tl.push(id);
    }
    return new Map(avail.map((c) => [c.id, c.text]));
  }

  function renderTimeline(p) {
    const textOf = syncTimeline();
    const solved = !!cf.solved?.timeline;
    p.append(h('p', { class: 'lb-hint', text: t('timeline.hint', '') }));
    const ol = h('ol', { class: `lb-timeline ${solved ? 'lb-solved' : ''}`.trim() });
    ui.tl.forEach((id, i) => {
      const text = textOf.get(id) || '';
      const bad = ui.tlBad.includes(i);
      const li = h('li', { class: `lb-tl ${bad ? 'lb-bad' : ''}`.trim() },
        h('span', { class: 'lb-tl-n', 'aria-hidden': 'true', text: String(i + 1) }),
        h('span', { class: 'lb-tl-text', text }));
      if (!solved) {
        li.append(h('span', { class: 'lb-tl-btns' },
          button({ class: 'btn small alt lb-mv', 'data-k': `tl-up-${id}`, 'aria-label': `${btnText('up', '↑')} ${text}`, 'aria-disabled': i === 0 ? 'true' : null, text: btnText('up', '↑'), onclick: () => moveTl(id, -1) }),
          button({ class: 'btn small alt lb-mv', 'data-k': `tl-down-${id}`, 'aria-label': `${btnText('down', '↓')} ${text}`, 'aria-disabled': i === ui.tl.length - 1 ? 'true' : null, text: btnText('down', '↓'), onclick: () => moveTl(id, 1) })));
      }
      ol.append(li);
    });
    for (let i = ui.tl.length; i < TIMELINE_LEN; i++) {
      ol.append(h('li', { class: 'lb-tl lb-ghost' },
        h('span', { class: 'lb-tl-n', 'aria-hidden': 'true', text: String(i + 1) }),
        h('span', { class: 'lb-tl-text', text: t('unknownClue', '???') })));
    }
    p.append(ol);
    if (solved) {
      p.append(h('div', { class: 'lb-done' }, h('span', { class: 'lb-stamp', 'aria-hidden': 'true', text: '✔' }), h('p', { class: 'lb-result lb-ok', text: t('timeline.ok', '') })));
    } else {
      if (ui.tl.length < TIMELINE_LEN) p.append(h('p', { class: 'lb-warn', text: t('timeline.need', '{n}/5', { n: ui.tl.length }) }));
      p.append(h('div', { class: 'lb-row' }, button({ class: 'btn small', 'data-k': 'tl-check', text: btnText('validate', 'VALIDAR'), onclick: checkTimeline })));
    }
  }

  function moveTl(id, d) {
    const i = ui.tl.indexOf(id);
    const j = i + d;
    if (i < 0 || j < 0 || j >= ui.tl.length) return;
    [ui.tl[i], ui.tl[j]] = [ui.tl[j], ui.tl[i]];
    ui.tlBad = [];
    play('click');
    render(`tl-${d < 0 ? 'up' : 'down'}-${id}`);
  }

  function checkTimeline() {
    const r = cf.submitTimeline([...ui.tl]);
    ui.tlBad = Array.isArray(r?.bad) ? r.bad : [];
    say(r?.text || '', !r?.ok);
    if (r?.ok) { play('celebrate'); render('tab-linea'); }
    else { play('wrong'); render(); }
  }

  // ---------- Tablero: teoría del caso ----------
  function slotValueText(s, cards) {
    if (s.value == null) return t('theory.empty', '—');
    if (s.kind === 'option') return s.options?.find((o) => o.id === s.value)?.text || String(s.value);
    // La carta puede haber cambiado (p. ej. «foto-pedazo» pasa a «foto» al armarla).
    return cards.find((c) => c.id === s.value)?.name || t('libreta.locked', 'Sin encontrar');
  }

  function renderBoard(p) {
    const slots = cf.theorySlots() || [];
    const cards = cf.cards();
    const charges = [];
    for (const s of slots) {
      let g = charges.find((c) => c.charge === s.charge);
      if (!g) charges.push((g = { charge: s.charge, title: s.chargeTitle, slots: [] }));
      g.slots.push(s);
    }
    p.append(h('p', { class: 'lb-hint', text: t('theory.hint', '') }));
    const board = h('div', { class: 'lb-board' });
    board.insertAdjacentHTML('afterbegin',
      '<svg class="lb-threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<polyline points="22,14 78,30 24,50 76,68 26,88" />' +
      '<polyline points="76,12 30,34 74,56 28,74 72,92" />' +
      '</svg>');
    for (const g of charges) {
      const col = h('div', { class: 'lb-charge', role: 'group', 'aria-labelledby': `lb-ch-${g.charge}` },
        h('h3', { class: 'lb-charge-title', id: `lb-ch-${g.charge}`, text: g.title }));
      g.slots.forEach((s, i) => {
        const key = `${s.charge}.${s.slot}`;
        const bad = ui.theoryBad.has(key);
        const val = slotValueText(s, cards);
        col.append(button({
          class: `lb-slot ${s.value == null ? 'lb-empty-slot' : ''} ${bad ? 'lb-bad' : ''} ${bad && ui.shake ? 'lb-shake' : ''} ${i % 2 ? 'lb-tilt-r' : 'lb-tilt-l'}`.replace(/\s+/g, ' ').trim(),
          'data-k': `slot-${key}`, 'aria-haspopup': 'dialog', 'aria-expanded': ui.picker?.key === key ? 'true' : 'false',
          'aria-label': `${s.label}: ${val}`,
          onclick: () => openPicker(s.charge, s.slot),
        }, h('span', { class: 'lb-slot-label', text: s.label }), h('span', { class: 'lb-slot-val', text: val })));
      });
      board.append(col);
    }
    p.append(board);
    let status = '';
    if (cf.solved?.theory) status = cf.canRequestTrial ? t('theory.ok', '') : t('theory.okNeedShadow', '');
    if (status) p.append(h('p', { class: 'lb-result lb-ok', text: status }));
    p.append(h('div', { class: 'lb-row' }, button({ class: 'btn small', 'data-k': 'theory-check', text: btnText('validate', 'VALIDAR'), onclick: checkTheory })));
  }

  function openPicker(charge, slot) {
    ui.picker = { charge, slot, key: `${charge}.${slot}`, fresh: true };
    play('click');
    render();
  }

  function closePicker(focusSlot = true) {
    const key = ui.picker?.key;
    ui.picker = null;
    render(focusSlot && key ? `slot-${key}` : undefined);
  }

  function pick(value) {
    const p = ui.picker;
    if (!p) return;
    cf.setTheory(p.charge, p.slot, value);
    ui.theoryBad.delete(p.key);
    play('click');
    closePicker();
  }

  function renderPicker() {
    pickerLayer.textContent = '';
    const p = ui.picker;
    if (!p || tab !== 'tablero') {
      pickerLayer.hidden = true;
      return;
    }
    const s = (cf.theorySlots() || []).find((x) => x.charge === p.charge && x.slot === p.slot);
    if (!s) { ui.picker = null; pickerLayer.hidden = true; return; }
    const list = h('div', { class: 'lb-pick-list scrolly' });
    if (s.kind === 'option') {
      for (const o of s.options || []) {
        list.append(button({ class: 'lb-pick', 'data-k': `pick-${o.id}`, 'aria-pressed': s.value === o.id ? 'true' : 'false', onclick: () => pick(o.id) },
          h('span', { class: 'lb-pick-name', text: o.text })));
      }
    } else {
      const cards = cf.cards();
      if (!cards.length) list.append(h('p', { class: 'lb-empty', text: t('libreta.emptyEvidence', '') }));
      for (const c of cards) {
        list.append(button({ class: `lb-pick lb-pick-${c.type}`, 'data-k': `pick-${c.id}`, 'aria-pressed': s.value === c.id ? 'true' : 'false', onclick: () => pick(c.id) },
          cardCanvas(c), h('span', { class: 'lb-pick-name', text: c.name })));
      }
    }
    const dlg = h('div', { class: 'panel lb-picker', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'lb-pick-title' },
      h('h3', { class: 'lb-pick-title', id: 'lb-pick-title', text: `${s.chargeTitle} · ${s.label}` }),
      h('p', { class: 'lb-hint', text: t('theory.pick', '') }),
      list,
      h('div', { class: 'lb-row' },
        button({ class: 'btn small alt', 'data-k': 'pick-clear', text: btnText('clear', 'BORRAR'), onclick: () => pick(null) }),
        button({ class: 'btn small alt', 'data-k': 'pick-cancel', text: btnText('cancel', 'CANCELAR'), onclick: () => closePicker() })));
    pickerLayer.append(dlg);
    pickerLayer.hidden = false;
    if (p.fresh) {
      p.fresh = false;
      const first = list.querySelector('[aria-pressed="true"]') || list.querySelector('button') || dlg.querySelector('button');
      // Se enfoca después de que render() termine de restaurar el foco anterior.
      queueMicrotask(() => first?.focus({ preventScroll: true }));
    }
  }

  function checkTheory() {
    const r = cf.checkTheory();
    ui.theoryBad = new Set(Array.isArray(r?.bad) ? r.bad : []);
    ui.shake = !r?.ok;
    say(r?.text || '', !r?.ok);
    play(r?.ok ? 'celebrate' : 'wrong');
    render(r?.ok && cf.canRequestTrial ? 'trial' : undefined);
  }

  // ---------- Abrir / cerrar ----------
  function hide() {
    isOpenFlag = false;
    ui.picker = null;
    if (el) el.hidden = true;
  }

  function close() {
    if (!isOpenFlag) return;
    hide();
    const back = returnFocus;
    returnFocus = null;
    if (back?.isConnected) back.focus?.({ preventScroll: true });
    else if (el?.contains(doc.activeElement)) doc.activeElement.blur?.();
    const cb = opts.onClose;
    opts = {};
    play('page');
    if (typeof cb === 'function') cb();
  }

  /** SOLICITAR AUDIENCIA: cierra la libreta (sin onClose) y le pasa el turno al juicio. */
  function requestTrial() {
    if (!cf?.canRequestTrial) return;
    const cb = opts.onRequestTrial;
    play('click');
    if (typeof cb !== 'function') return;
    hide();
    if (el?.contains(doc.activeElement)) doc.activeElement.blur?.();
    returnFocus = null;
    opts = {};
    cb();
  }

  function open(caseFile, o = {}) {
    if (!caseFile) return;
    if (!el) build();
    if (caseFile !== lastCase) {
      ui = freshUi();
      lastCase = caseFile;
    }
    cf = caseFile;
    opts = o || {};
    if (o?.tab && TABS.includes(o.tab)) tab = o.tab;
    const wasOpen = isOpenFlag;
    if (!wasOpen) {
      const a = doc.activeElement;
      returnFocus = a && a !== doc.body && !el.contains(a) ? a : null;
      ui.msg = '';
      ui.picker = null;
    }
    isOpenFlag = true;
    el.hidden = false;
    play('page');
    render();
    tabBtns[tab]?.focus({ preventScroll: true });
  }

  return {
    open,
    close,
    isOpen: () => isOpenFlag,
    refresh: () => { if (isOpenFlag) render(); },
  };
}
