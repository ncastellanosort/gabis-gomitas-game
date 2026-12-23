// Reglas del nivel 5 (ver los ganchos en index.js). Sin DOM: corre en las pruebas.
//
// g.nb guarda lo propio de la partida:
//   zonas[i]      0..1, cuánta luz tiene cada zona (la prende su objeto)
//   faroles[i]    prendido o no
//   guirnaldas[i] { on, t, off }: sostienen solo si están prendidas
//   ventanas[i]   recuerdo ya visto
//   chif          desenredado; nino: ya está en el pesebre; arbol: 0..1 luces del árbol
import { HALF_W } from '../player.js';

const FALLA = 2; // guirnalda con mal contacto
export const FALLA_AGUANTA = 2.4; // segundos con ella encima antes de apagarse
export const FALLA_VUELVE = 1.6;
const COLORES = ['#ff4d6d', '#ffd60a', '#52d273', '#4d96ff', '#ff9f1c', '#ffffff'];
const NADA = { left: false, right: false, jump: false };
const TX = (g) => g.config.texts.nochebuena;

let hieloDe = null;
let hielo = null;
// En el hielo arranca y frena despacio; el salto es el mismo.
export function fisicaHielo(base) {
  if (hieloDe !== base) {
    hieloDe = base;
    hielo = { ...base, accel: base.accel * 0.42, friction: base.friction * 0.13, maxSpeed: base.maxSpeed * 1.18 };
  }
  return hielo;
}
export const enHielo = (lvl, x) => x >= lvl.hielo[0] && x < lvl.hielo[1];

export function reset(g) {
  const lvl = g.level;
  g.mood = 0;
  g.nb = {
    zonas: lvl.zonas.map(() => 0),
    faroles: lvl.faroles.map(() => false),
    guirnaldas: lvl.thoughts.map(() => ({ on: false, t: 0, off: 0 })),
    ventanas: lvl.ventanas.map(() => false),
    abrir: null, // { i, t }: la carta de esa ventana se abre en t segundos
    chif: false,
    nino: false,
    arbol: 0,
    todo: false, // final: se prende el barrio entero
    estrella: null, // vuelo de la estrella: 0..1
    dichos: {},
    pipu: { vx: 1, dir: 1 },
  };
  lvl.gate = (i) => g.nb.guirnaldas[i].on;
  g.player.p = g.physicsFor(0);
}

export function physics(g) {
  return enHielo(g.level, g.player.x) ? fisicaHielo(g.config.physics) : g.config.physics;
}

const cerca = (g, o, dx, dy = 26) => Math.abs(g.player.x - o.x) < dx && Math.abs(g.player.y - o.y) < dy;

export function check(g) {
  const pl = g.player;
  pl.p = physics(g);
  if (g.ending || pl.x < g.level.goalX || !pl.onGround || pl.y < g.level.arbol.y - 1) return;
  if (g.count === g.total) {
    g.ending = { t: 0, phase: 0, done: {} };
    g.state = 'ending';
    g.bubbles = {};
    g.emit('endingStart');
  } else if (g.missingCd <= 0) {
    g.missingCd = 7;
    const T = TX(g);
    const faltan = g.gomitas.filter((o) => !o.collected).map((o) => T.pieces[o.kind].name);
    const cosas = faltan.length > 1 ? faltan.slice(0, -1).join(', ') + T.y + faltan.at(-1) : faltan[0];
    g.say('her', T.falta.replace('{cosas}', cosas), 4.2);
    g.emit('missing', { missing: faltan.length });
  }
}

function prender(g, i) {
  const gu = g.nb.guirnaldas[i];
  if (gu.on || gu.off > 0) return false;
  gu.on = true;
  gu.t = 0;
  const th = g.level.thoughts[i];
  COLORES.forEach((color, k) => g.burst('spark', th.x + (k - 2.5) * 14, th.y + 4, 3, { color, speed: 40 }));
  return true;
}

export function update(g, dt) {
  const nb = g.nb;
  const lvl = g.level;
  const pl = g.player;
  const T = TX(g);

  lvl.faroles.forEach((f, i) => {
    if (nb.faroles[i] || Math.abs(pl.x - f.x) > 14) return;
    nb.faroles[i] = true;
    g.burst('spark', f.x, f.y - 34, 9, { color: '#fff3a6', speed: 55 });
    g.emit('farol');
  });

  for (const e of lvl.enchufes) {
    if (nb.dichos[`e${e.i}`] || !cerca(g, e, 9, 20)) continue;
    nb.dichos[`e${e.i}`] = true;
    prender(g, e.i);
    g.say('her', T.enchufe[e.i], 2.8);
    g.emit('enchufe');
  }

  // La guirnalda con mal contacto se apaga si se queda encima, y vuelve sola.
  const falla = nb.guirnaldas[FALLA];
  const th = lvl.thoughts[FALLA];
  if (falla.off > 0) {
    falla.off -= dt;
    if (falla.off <= 0) { falla.on = true; falla.t = 0; }
  } else if (falla.on) {
    const encima = pl.onGround && Math.abs(pl.y - th.y) < 0.5 && pl.x + HALF_W > th.c0 * 16 && pl.x - HALF_W < (th.c1 + 1) * 16;
    falla.t = encima ? falla.t + dt : Math.max(0, falla.t - dt * 2);
    if (falla.t >= FALLA_AGUANTA) {
      falla.on = false;
      falla.off = FALLA_VUELVE;
      g.emit('apagon');
    }
  }

  lvl.ventanas.forEach((v, i) => {
    if (nb.ventanas[i] || !pl.onGround || !cerca(g, v, 11, 4)) return;
    nb.ventanas[i] = true;
    g.burst('spark', v.x, v.y - 22, 14, { color: '#ffd98a', speed: 60 });
    g.burst('heart', v.x, v.y - 26, 5, { speed: 35, up: 30 });
    nb.abrir = { i, t: 0.55 }; // que alcance a verse el brillo antes de la carta
    g.emit('recuerdo', { i, toast: nb.ventanas.every(Boolean) ? T.recuerdosTodos : undefined });
  });
  if (nb.abrir && (nb.abrir.t -= dt) <= 0) {
    const { i } = nb.abrir;
    nb.abrir = null;
    g.emit('carta', { cartas: [T.recuerdos[i]] });
  }

  for (const m of g.moments) {
    if (m.said || g.free || Math.abs(pl.x - m.x) > 10) continue;
    m.said = true;
    g.say('her', T.momentos[m.line], 3.6);
  }

  // El elenco habla cuando ella se acerca.
  const habla = (clave, who, texto, dx = 46) => {
    if (nb.dichos[clave] || !cerca(g, g.suspects[who], dx, 40)) return;
    nb.dichos[clave] = true;
    g.say(who, texto, 3.8);
  };
  habla('pipu', 'pipu', T.pipu[0]);
  if (nb.dichos.pipu && !g.bubbles.pipu && g.gomitas[2].collected) habla('pipu2', 'pipu', T.pipu[1]);
  if (!nb.chif) habla('chif', 'chif', T.chif.antes);
  else if (!g.bubbles.chif && pl.x > lvl.zonas[4] * 16 - 60) nb.dichos.lejosChif = true;
  if (nb.chif && nb.dichos.lejosChif) habla('chif3', 'chif', T.chif.luego);
  if (!nb.nino) habla('tiana', 'tiana', T.tiana.antes);
  habla('carino', 'carino', T.carino, 40);

  // Con el Niño Dios encima, al pasar por el pesebre lo pone en su camita.
  if (!nb.nino && g.gomitas[3].collected && cerca(g, lvl.establo, 12, 6)) {
    nb.nino = true;
    g.burst('spark', lvl.establo.x, lvl.establo.y - 12, 18, { color: '#fff3a6', speed: 70 });
    g.say('her', T.ponerNino, 2.6);
    g.say('tiana', T.tiana.despues, 4.4);
    g.emit('recuerdo', {});
  }
}

// Desenredar a Chif: tecla E o botón junto a él.
const juntoAChif = (g) => !g.nb.chif && g.state === 'playing' && cerca(g, g.suspects.chif, 24, 20);
// Una ventana ya vista se puede volver a leer.
const ventanaVista = (g) => (g.state === 'playing' && !g.nb.abrir ? g.level.ventanas.findIndex((v, i) => g.nb.ventanas[i] && cerca(g, v, 14, 6)) : -1);
export const actionLabel = (g) => (juntoAChif(g) ? TX(g).desenredar : ventanaVista(g) >= 0 ? TX(g).verRecuerdo : '');
// Las cartas del final: primero las que no encontró, y de última la de este 24.
export function cartas(g) {
  const T = TX(g);
  return [...T.recuerdos.filter((_, i) => !g.nb.ventanas[i]).map((c) => ({ ...c, button: T.siguiente })), T.letter];
}
export function action(g) {
  const i = ventanaVista(g);
  if (i >= 0 && !juntoAChif(g)) { g.emit('carta', { cartas: [TX(g).recuerdos[i]] }); return true; }
  if (!juntoAChif(g)) return false;
  g.nb.chif = true;
  const c = g.suspects.chif;
  COLORES.forEach((color) => g.burst('spark', c.x, c.y - 8, 4, { color, speed: 80 }));
  prender(g, 3);
  g.say('chif', TX(g).chif.despues, 3.8);
  g.emit('desenredo');
  return true;
}

export function always(g, dt) {
  const nb = g.nb;
  const k = 1 - Math.exp(-dt * 1.8);
  nb.zonas.forEach((z, i) => { nb.zonas[i] += ((nb.todo || g.gomitas[i]?.collected ? 1 : 0) - z) * k; });
  if (nb.todo) nb.arbol = Math.min(1, nb.arbol + dt / 1.6);

  // Pipu patina de lado a lado y frena en las puntas.
  const p = g.suspects.pipu;
  const [a, b] = g.level.pista;
  const s = nb.pipu;
  if (p.x > b - 26) s.dir = -1;
  else if (p.x < a + 26) s.dir = 1;
  s.vx += (s.dir * 62 - s.vx) * Math.min(1, dt * 1.7);
  p.x = Math.max(a, Math.min(b, p.x + s.vx * dt));
  p.facing = s.vx < 0 ? -1 : 1;
  for (const id of ['chif', 'tiana', 'carino']) {
    const c = g.suspects[id];
    if (Math.abs(g.player.x - c.x) > 6) c.facing = g.player.x < c.x ? -1 : 1;
  }
}

function cohete(g) {
  const { w, h } = g.view;
  const x = g.cam.x + w * (0.08 + Math.random() * 0.84);
  const y = g.cam.y + h * (0.06 + Math.random() * 0.3);
  const c = COLORES[(Math.random() * COLORES.length) | 0];
  g.burst('spark', x, y, 16, { color: c, speed: 85 });
  g.burst('spark', x, y, 6, { color: '#ffffff', speed: 40 });
}

export function ending(g, dt) {
  const e = g.ending;
  const pl = g.player;
  const n = g.npc;
  const T = TX(g).final;
  const ar = g.level.arbol;
  pl.p = physics(g);
  e.t += dt;
  g.arya.override = { x: ar.x - 62, y: ar.y, sit: true, face: 1 };

  if (e.phase === 0) {
    // Camina sola hasta el pie del árbol.
    const meta = ar.x - 36;
    const dir = pl.x < meta - 2 ? 1 : pl.x > meta + 2 ? -1 : 0;
    pl.update(dt, { left: dir < 0, right: dir > 0, jump: false });
    pl.events.length = 0;
    if ((dir === 0 && pl.onGround && Math.abs(pl.vx) < 5) || e.t > 6) {
      if (e.t > 6) { pl.x = meta; pl.y = ar.y; pl.vy = 0; pl.onGround = true; }
      pl.vx = 0;
      pl.facing = 1;
      e.phase = 1;
      e.t = 0;
    }
    return;
  }

  pl.update(dt, NADA);
  pl.events.length = 0;
  pl.facing = 1;
  const at = (t, key, fn) => { if (e.t >= t && !e.done[key]) { e.done[key] = true; fn(); } };

  at(0.4, 'pone', () => g.say('her', T.pone, 2.4));
  at(2, 'vuela', () => { g.nb.estrella = 0; g.emit('estrella'); });
  if (g.nb.estrella !== null && g.nb.estrella < 1) {
    g.nb.estrella = Math.min(1, g.nb.estrella + dt / 1.7);
    const s = posEstrella(g);
    if (Math.random() < dt * 40) g.spawn({ type: 'spark', x: s.x, y: s.y, vx: (Math.random() - 0.5) * 20, vy: 14, life: 0.6, g: 0, color: '#fff3a6' });
  }
  at(3.9, 'luz', () => {
    g.nb.todo = true;
    g.nb.faroles.fill(true);
    g.nb.guirnaldas.forEach((x) => { x.on = true; x.off = 0; x.t = 0; });
    pl.cheer = true;
    g.burst('spark', ar.x, ar.y - ar.alto, 30, { color: '#fff3a6', speed: 130 });
    g.emit('bigText');
  });
  at(6.4, 'quieta', () => { pl.cheer = false; });
  at(6.8, 'sale', () => {
    Object.assign(n, { hidden: false, x: ar.x + 50, y: ar.y, facing: -1, state: 'idle', spoken: true, cheerT: 0, love: false });
    g.burst('puff', n.x, n.y - 12, 10, { speed: 45 });
    g.emit('poof');
  });
  if (e.done.sale && !e.done.love) n.x += (ar.x - 4 - n.x) * Math.min(1, dt * 2);
  at(7.8, 'c1', () => g.say('him', T.confiesa1, 2.8));
  at(10.8, 'c2', () => g.say('him', T.confiesa2, 3.6));
  at(14.6, 'ella', () => g.say('her', T.ella, 3));
  at(17.8, 'love', () => {
    n.love = true;
    pl.cheer = true;
    g.say('him', T.el, 3.6);
    g.burst('heart', (pl.x + n.x) / 2, pl.y - 26, 18, { speed: 80, up: 80 });
  });
  if (e.done.love) pl.x += (n.x - 14 - pl.x) * Math.min(1, dt * 3);
  at(21.8, 'carta', () => { e.letter = true; g.emit('letter'); });

  if (g.nb.todo) {
    g.fxT -= dt;
    if (g.fxT <= 0) {
      g.fxT = 0.45 + Math.random() * 0.4;
      cohete(g);
      if (!e.letter && Math.random() < 0.5) g.emit('cohete');
    }
  }
}

// La estrella sube en arco desde sus manos hasta la punta del árbol.
export function posEstrella(g) {
  const ar = g.level.arbol;
  const k = g.nb.estrella ?? 0;
  const s = k * k * (3 - 2 * k);
  const x0 = ar.x - 36, y0 = ar.y - 30;
  return { x: x0 + (ar.x - x0) * s - Math.sin(s * Math.PI) * 22, y: y0 + (ar.y - ar.alto - 4 - y0) * s };
}

// Paseo libre después del final: siguen los fuegos artificiales, más espaciados.
export function fx(g, dt) {
  if (g.state !== 'playing') return;
  g.fxT -= dt;
  if (g.fxT > 0) return;
  if (g.free) { g.fxT = 1.4 + Math.random(); cohete(g); return; }
  g.fxT = 0.8;
  const p = g.suspects.pipu;
  if (Math.abs(p.x - g.player.x) < 220) g.spawn({ type: 'spark', x: p.x - p.facing * 6, y: p.y - 1, vx: -p.facing * 12, vy: -8, life: 0.3, g: 0, color: '#e6f6ff' });
}

export function camera(g) {
  if (!g.ending || g.free) {
    // Junto a una ventana secreta queda centrada: el recuerdo cabe entre el marcador y los botones.
    const enVentana = g.nb && g.level.ventanas.some((v) => cerca(g, v, 26, 6));
    const x = enVentana ? g.player.x - g.view.w * 0.525 : g.player.x + g.player.facing * 22 - g.view.w / 2;
    return { x, y: g.player.y - 20 - g.view.h * 0.56 };
  }
  // En el final se ve el árbol completo; con el cartel, sube a los personajes.
  const ar = g.level.arbol;
  const { w, h } = g.view;
  return { x: ar.x - 14 - w / 2, y: g.state === 'won' ? g.level.height - h + 28 : ar.y - ar.alto - 24 };
}

export function speaker(g, who) {
  const s = g.suspects[who];
  return who === 'pipu' && s ? { x: s.x, y: s.y - 26 } : null;
}
