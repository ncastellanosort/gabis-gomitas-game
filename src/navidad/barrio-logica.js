// Reglas del nivel 5 en primera persona (ver los ganchos en index.js). Sin DOM.
// Las posiciones van en casillas del mapa (src/levels/barrio.js); a = hacia dónde mira.
import { MACIZAS, ADENTRO, zonaDe } from '../levels/barrio.js';

export const OJO = 0.5; // altura de los ojos, en casillas
const RADIO = 0.24;
const VEL = 2.7, VEL_ATRAS = 1.7, GIRO = 2.5;
const COLORES = ['#ff4d6d', '#ffd60a', '#52d273', '#4d96ff', '#ff9f1c', '#ffffff'];
const TX = (g) => g.config.texts.barrio;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const ang = (d) => Math.atan2(Math.sin(d), Math.cos(d));
const suave = (k) => k * k * (3 - 2 * k);

export function reset(g) {
  const L = g.level;
  g.mood = 0;
  const s = {
    x: L.inicio.x, y: L.inicio.y, a: L.inicio.a, vx: 0, vy: 0, giro: 0,
    pitch: 0, bob: 0, andado: 0,
    puerta: false, // el garaje, abierto con 4 cosas
    cajas: { 1: false, 2: false, 3: false },
    chif: 0, // tirones para desenredarlo (3 = libre)
    pipu: { pidio: false, bufanda: 0, x: L.uno('P').x, dir: 1, vx: 0 }, // bufanda: 0 perdida, 1 la lleva, 2 entregada
    nino: false,
    zonas: [0, 0, 0, 0, 0],
    faroles: L.cosas.L.map(() => false),
    velas: L.cosas['*'].map(() => false),
    casas: {}, // tramo de casa → 0..1, prendida al acercarse
    cuadros: L.cuadros.map(() => false),
    abrir: null,
    dichos: {},
    arya: { x: L.inicio.x - 0.7, y: L.inicio.y - 0.9, moving: false, sit: true, dir: 1, ladra: 9, mimo: 0, vuelve: false },
    meta: null, campo: null, campoDe: '',
    part: [], // partículas en 3D
    muestra: null, // objeto recién encontrado, en la mano
    todo: false, arbol: 0, estrella: null, him: null, amigos: false,
    luz: 0, // sube cada vez que cambia alguna luz (para recalcularlas)
  };
  g.fp = s;
  g.moments = [];
  g.look = (dx) => { if (g.state === 'playing') s.a = ang(s.a + dx); };
  g.tapAt = () => false; // aquí tocar es mirar o usar: main.js llama a examine()
}

// ---------- Mapa ----------
export function solida(g, x, y) {
  const ch = g.level.en(x, y);
  return MACIZAS.includes(ch) || (ch === 'X' && !g.fp.puerta);
}
const REDONDOS = { T: 0.34, L: 0.16, A: 0.95, N: 0.62, C: 0.7, O: 0.6, R: 0.6, B: 0.55, E: 0, M: 0.4, 1: 0.45, 2: 0.45, 3: 0.45 };
function redondos(g) {
  const L = g.level;
  if (!L.redondos) L.redondos = Object.entries(REDONDOS).flatMap(([ch, r]) => (r ? L.cosas[ch].map((p) => ({ ...p, r })) : []));
  return L.redondos;
}
function libre(g, x, y) {
  for (const dx of [-RADIO, RADIO]) for (const dy of [-RADIO, RADIO]) if (solida(g, x + dx, y + dy)) return false;
  return true;
}
function mover(g, dx, dy) {
  const s = g.fp;
  if (libre(g, s.x + dx, s.y)) s.x += dx; else s.vx = 0;
  if (libre(g, s.x, s.y + dy)) s.y += dy; else s.vy = 0;
  for (const c of g.free ? [...redondos(g), { ...s.him, r: 0.3 }] : redondos(g)) {
    const d = dist(s, c), m = c.r + RADIO * 0.8;
    if (d >= m || d < 1e-6) continue;
    const nx = c.x + ((s.x - c.x) / d) * m, ny = c.y + ((s.y - c.y) / d) * m;
    if (libre(g, nx, s.y)) s.x = nx;
    if (libre(g, s.x, ny)) s.y = ny;
  }
}

// ---------- Caminar ----------
export function play(g, dt, input) {
  const s = g.fp;
  s.pitch -= s.pitch * Math.min(1, dt * 4);
  const adelante = !!input.up, atras = !!input.down;
  // Espacio sirve para coger (en el teléfono, SALTAR es CAMINAR y llega como `up`).
  if (input.jump && !input.up && !s.espacio) action(g);
  s.espacio = !!input.jump;
  const quiere = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  s.giro += (quiere * GIRO - s.giro) * Math.min(1, dt * (quiere ? 7 : 14));
  s.a = ang(s.a + s.giro * dt);
  const v = adelante ? VEL : atras ? -VEL_ATRAS : 0;
  const hielo = g.level.en(s.x, s.y) === '~';
  const k = Math.min(1, dt * (hielo ? 1.3 : 9));
  s.vx += (Math.cos(s.a) * v * (hielo ? 1.15 : 1) - s.vx) * k;
  s.vy += (Math.sin(s.a) * v * (hielo ? 1.15 : 1) - s.vy) * k;
  const x0 = s.x, y0 = s.y;
  mover(g, s.vx * dt, s.vy * dt);
  const paso = Math.hypot(s.x - x0, s.y - y0);
  const antes = Math.floor(s.andado / 0.85);
  s.andado += paso;
  s.bob = hielo ? 0 : Math.sin(s.andado * Math.PI / 0.85) * Math.min(1, paso / dt / 2);
  if (Math.floor(s.andado / 0.85) !== antes) g.emit(hielo ? 'patin' : 'paso');
  // La protagonista de plataformas se queda quieta: aquí no se usa.
  const pl = g.player;
  Object.assign(pl, { x: g.level.start.x, y: g.level.start.y, vx: 0, vy: 0, onGround: true });
}

// ---------- Lo que tiene cerca y puede usar ----------
function cercano(g) {
  const s = g.fp, L = g.level, A = TX(g).accion;
  const op = [];
  const pon = (p, r, label, fn) => {
    const d = dist(s, p);
    if (d > r) return;
    const giro = Math.abs(ang(Math.atan2(p.y - s.y, p.x - s.x) - s.a));
    if (giro > (d < 0.75 ? 1.3 : 0.62)) return;
    op.push({ d: d + giro * 0.6, label, fn });
  };
  for (const n of [1, 2, 3]) if (!s.cajas[n]) pon(L.uno(String(n)), 1.35, A.caja, () => abrirCaja(g, n));
  if (!tiene(g, 'bunuelos')) pon(L.uno('B'), 1.5, A.bunuelos, () => { recoger(g, 'bunuelos', L.uno('B')); g.say('carino', TX(g).carino[1], 3.4); });
  pon(L.uno('R'), 1.4, A.carino, () => g.say('carino', TX(g).carino[tiene(g, 'bunuelos') ? 1 : 0], 3.4));
  pon({ x: s.pipu.x, y: L.uno('P').y }, 1.7, A.pipu, () => hablarPipu(g));
  if (!s.pipu.bufanda) pon(L.uno('V'), 1.5, A.bufanda, () => {
    s.pipu.bufanda = 1;
    chispas(g, L.uno('V'), 0.2, 12);
    g.say('her', TX(g).bufanda, 3);
    g.emit('bufanda');
  });
  if (s.chif < 3) pon(L.uno('C'), 1.5, A.chif, () => desenredar(g));
  pon(L.uno('O'), 1.4, A.tiana, () => g.say('tiana', s.nino ? TX(g).tiana.despues : s.dichos.tiana && !tiene(g, 'nino') ? TX(g).tiana.falta : TX(g).tiana.antes, 3.8));
  if (tiene(g, 'nino') && !s.nino) pon(L.uno('N'), 1.8, A.nino, () => ponerNino(g));
  if (s.puerta && !tiene(g, 'estrella')) pon(L.uno('E'), 1.5, A.estrella, () => recoger(g, 'estrella', L.uno('E')));
  if (!s.puerta) pon(L.uno('X'), 1.5, A.puerta, () => { g.say('her', TX(g).puerta, 3); g.emit('cerrada'); });
  L.cuadros.forEach((q, i) => { if (s.cuadros[i] && !s.abrir) pon(q, 1.5, A.foto, () => g.emit('carta', { cartas: [TX(g).recuerdos[i]] })); });
  for (const m of L.cosas.M) pon(m, 1.2, A.muneco, () => g.say('her', TX(g).muneco, 2.6));
  if (!op.length && s.arya.sit) pon(s.arya, 1.05, A.arya, () => { s.arya.mimo = 1.4; g.say('arya', TX(g).aryaMimo, 1.6); corazones(g, s.arya, 0.35, 5); g.emit('bark'); });
  return op.sort((a, b) => a.d - b.d)[0];
}
export const actionLabel = (g) => (espera(g) ? TX(g).regalo.boton : g.state === 'playing' ? cercano(g)?.label || '' : '');
export function action(g) {
  if (espera(g)) { g.ending.regalo.abre = true; return true; }
  const c = g.state === 'playing' && cercano(g);
  if (!c) return false;
  c.fn();
  return true;
}

const INDICE = { bolas: 0, bunuelos: 1, natilla: 2, nino: 3, estrella: 4 };
export const tiene = (g, kind) => g.gomitas[INDICE[kind]].collected;
function recoger(g, kind, p) {
  const s = g.fp;
  if (tiene(g, kind)) return;
  s.muestra = { kind, t: 0 };
  chispas(g, p, 0.4, 26);
  g.collectGomita(g.gomitas[INDICE[kind]]);
  s.luz++;
  if (g.count === g.total - 1 && !tiene(g, 'estrella')) s.porAbrir = 2.6;
}
function abrirCaja(g, n) {
  const s = g.fp;
  s.cajas[n] = true;
  g.emit('caja');
  if (n === 1) recoger(g, 'bolas', g.level.uno('1'));
  else g.say('her', TX(g).cajas[n], 3.4);
}
function hablarPipu(g) {
  const s = g.fp, T = TX(g).pipu;
  if (s.pipu.bufanda === 2) { g.say('pipu', T.luego, 3); return; }
  if (s.pipu.bufanda === 1) {
    s.pipu.bufanda = 2;
    g.say('pipu', T.gracias, 3.8);
    recoger(g, 'natilla', { x: s.pipu.x, y: g.level.uno('P').y });
    return;
  }
  g.say('pipu', s.pipu.pidio ? T.espera : T.pide, 4);
  s.pipu.pidio = true;
}
function desenredar(g) {
  const s = g.fp, T = TX(g).chif, c = g.level.uno('C');
  s.chif++;
  chispas(g, c, 0.25, 10);
  if (s.chif < 3) { g.say('chif', T.mitad[s.chif - 1], 2.4); g.emit('jalon'); return; }
  g.say('chif', T.despues, 3.8);
  g.emit('desenredo');
  recoger(g, 'nino', c);
}
function ponerNino(g) {
  const s = g.fp, n = g.level.uno('N');
  s.nino = true;
  s.luz++;
  chispas(g, n, 0.3, 24);
  g.say('her', TX(g).ponerNino, 2.6);
  g.say('tiana', TX(g).tiana.despues, 4.4);
  g.emit('recuerdo', {});
}

// Cada tramo de casas de 4 x 4 casillas se prende cuando ella pasa cerca.
export const tramo = (c, f) => `${c >> 2},${f >> 2}`;

// ---------- Cada paso ----------
export function update(g, dt) {
  const s = g.fp, L = g.level, T = TX(g);
  const vez = (clave, cond, fn) => { if (!s.dichos[clave] && cond) { s.dichos[clave] = true; fn(); } };

  for (let f = Math.floor(s.y) - 2; f <= s.y + 2; f++) for (let c = Math.floor(s.x) - 2; c <= s.x + 2; c++) {
    if (MACIZAS.includes(L.piso[f]?.[c] ?? '+') && !ADENTRO.includes(L.en(s.x, s.y))) s.casas[tramo(c, f)] = true;
  }
  L.cosas.L.forEach((f, i) => {
    if (s.faroles[i] || dist(s, f) > 1.7) return;
    s.faroles[i] = true;
    s.luz++;
    chispas(g, f, 0.95, 10, '#fff3a6');
    g.emit('farol');
  });
  L.cosas['*'].forEach((v, i) => {
    if (s.velas[i] || dist(s, v) > 0.85) return;
    s.velas[i] = true;
    s.luz++;
    g.hearts[i].collected = true;
    g.heartCount++;
    chispas(g, v, 0.2, 6, '#ffd98a');
    g.emit('heart', { hearts: g.heartCount });
  });
  L.cuadros.forEach((q, i) => {
    // De frente y mirándola: que la vea antes de que se abra la carta.
    if (s.cuadros[i] || s.abrir || dist(s, q) > 1.6) return;
    if (Math.abs(ang(Math.atan2(-q.ny, -q.nx) - s.a)) > 0.8 || (s.x - q.x) * q.nx + (s.y - q.y) * q.ny < 0.2) return;
    s.cuadros[i] = true;
    s.abrir = { i, t: 0.7 };
    corazones(g, { x: q.x + q.nx * 0.1, y: q.y + q.ny * 0.1 }, 0.5, 6);
    g.emit('recuerdo', { i, toast: s.cuadros.every(Boolean) ? T.recuerdosTodos : undefined });
  });
  if (s.abrir && (s.abrir.t -= dt) <= 0) {
    const { i } = s.abrir;
    s.abrir = null;
    g.emit('carta', { cartas: [T.recuerdos[i]] });
  }

  if (!g.free) {
    vez('inicio', g.time > 0.6, () => g.say('her', T.inicio, 4));
    vez('espejo', dist(s, L.espejo) < 1.1 && Math.cos(s.a) > 0.8, () => g.say('her', T.espejo, 2.2));
    vez('olor', !tiene(g, 'bunuelos') && s.x > 20 && s.y < 12, () => g.say('her', T.olor, 3.4));
    vez('hielo', L.en(s.x, s.y) === '~', () => g.say('her', T.hielo, 3));
    vez('carino', dist(s, L.uno('R')) < 2.6 && L.en(s.x, s.y) === '=', () => g.say('carino', T.carino[0], 3.4));
    vez('chif', s.chif === 0 && dist(s, L.uno('C')) < 3, () => g.say('chif', T.chif.antes, 3.6));
    vez('tiana', dist(s, L.uno('O')) < 2.6 && !s.nino, () => g.say('tiana', T.tiana.antes, 3.6));
    vez('garaje', s.puerta && s.y < 5 && s.x > 15 && s.x < 21, () => g.say('her', T.garaje, 3.6));
    vez('chif3', s.nino && dist(s, L.uno('C')) < 2.2, () => g.say('chif', T.chif.luego, 3));
  }
  // Con cuatro cosas se destapa el garaje.
  if (s.porAbrir > 0 && (s.porAbrir -= dt) <= 0) {
    s.puerta = true;
    s.campoDe = '';
    s.luz++;
    g.say('her', T.abre, 4);
    g.emit('porton');
  }
  // Llegar al árbol
  const ar = L.uno('A');
  if (!g.ending && dist(s, ar) < 3) {
    if (g.count === g.total) empezarFinal(g);
    else if (g.missingCd <= 0) {
      g.missingCd = 14;
      const f = g.gomitas.filter((o) => !o.collected).map((o) => T.pieces[o.kind].name);
      g.say('her', T.falta.replace('{cosas}', f.length > 1 ? f.slice(0, -1).join(', ') + T.y + f.at(-1) : f[0]), 4);
      g.emit('missing', { missing: f.length });
    }
  }
  // El olorcito que sale de la cocina
  if (!tiene(g, 'bunuelos') && Math.random() < dt * 7) {
    const c = caminoOlor(g);
    const p = c[(Math.random() * c.length) | 0];
    if (dist(s, p) < 9) s.part.push({ tipo: 'olor', x: p.x + azar(0.5), y: p.y + azar(0.5), z: 0.35 + Math.random() * 0.2, vx: 0, vy: 0, vz: 0.12, g: 0, t: 1.8, max: 1.8, color: '#ffd9a0' });
  }
}

export function always(g, dt) {
  const s = g.fp, L = g.level;
  const k = 1 - Math.exp(-dt * 1.8);
  s.zonas.forEach((z, i) => { s.zonas[i] += ((s.todo || g.gomitas[i].collected ? 1 : 0) - z) * k; });
  if (s.todo) s.arbol = Math.min(1, s.arbol + dt / 1.6);
  if (s.muestra && (s.muestra.t += dt) > 2.2) s.muestra = null;
  // Pipu patina de lado a lado; si ella está cerca, frena a conversar.
  const p = s.pipu, base = L.uno('P');
  if (p.x > base.x + 4.5) p.dir = -1; else if (p.x < base.x - 5) p.dir = 1;
  const quieto = g.state !== 'title' && Math.hypot(s.x - p.x, s.y - base.y) < 2.2;
  p.vx += ((quieto ? 0 : p.dir * 2) - p.vx) * Math.min(1, dt * (quieto ? 5 : 1.7));
  p.x += p.vx * dt;
  for (let i = s.part.length - 1; i >= 0; i--) {
    const q = s.part[i];
    if ((q.t -= dt) <= 0) { s.part.splice(i, 1); continue; }
    q.vz -= q.g * dt;
    q.x += q.vx * dt; q.y += q.vy * dt; q.z = Math.max(0.02, q.z + q.vz * dt);
  }
}

// ---------- Partículas ----------
const azar = (r) => (Math.random() * 2 - 1) * r;
function parte(g, q) { const P = g.fp.part; if (P.length > 420) P.shift(); P.push({ g: 0, ...q, max: q.t }); }
function chispas(g, p, z, n, color) {
  for (let i = 0; i < n; i++) parte(g, { tipo: 'chispa', x: p.x, y: p.y, z, vx: azar(1), vy: azar(1), vz: 0.4 + Math.random() * 1.2, g: 2.4, t: 0.5 + Math.random() * 0.6, color: color || COLORES[i % COLORES.length] });
}
function corazones(g, p, z, n) {
  for (let i = 0; i < n; i++) parte(g, { tipo: 'corazon', x: p.x + azar(0.2), y: p.y + azar(0.2), z, vx: azar(0.25), vy: azar(0.25), vz: 0.3 + Math.random() * 0.3, t: 1.1 + Math.random() * 0.6, color: '#ff4d6d' });
}
function cohete(g) {
  const s = g.fp, a = s.a + azar(0.75), d = 9 + Math.random() * 6;
  const c = { x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, z: 4.2 + Math.random() * 3.4 };
  const color = COLORES[(Math.random() * COLORES.length) | 0];
  for (let i = 0; i < 34; i++) {
    const u = Math.random() * 6.283, w = Math.acos(azar(1)), v = 1.5 + Math.random() * 0.5;
    parte(g, { tipo: 'cohete', ...c, vx: Math.cos(u) * Math.sin(w) * v, vy: Math.sin(u) * Math.sin(w) * v, vz: Math.cos(w) * v + 0.3, g: 0.9, t: 1.1 + Math.random() * 0.6, color: i % 5 ? color : '#ffffff' });
  }
}
export function fx(g, dt) {
  if (!g.free || g.state !== 'playing') return;
  g.fxT -= dt;
  if (g.fxT > 0) return;
  g.fxT = 1.2 + Math.random();
  cohete(g);
}

// ---------- Arya: va adelante, mostrando el camino a lo que falta ----------
const VECINOS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function transitable(g, c, f) {
  const L = g.level;
  if (f < 0 || c < 0 || f >= L.alto || c >= L.ancho || solida(g, c + 0.5, f + 0.5)) return false;
  return !L.tapadas.has(f * L.ancho + c);
}
// Distancia (en casillas) desde cada sitio hasta un punto.
export function campo(g, meta) {
  const L = g.level;
  if (!L.tapadas) L.tapadas = new Set(['T', 'L', 'A', 'N'].flatMap((ch) => L.cosas[ch]).map((p) => Math.floor(p.y) * L.ancho + Math.floor(p.x)));
  const D = new Float32Array(L.ancho * L.alto).fill(Infinity);
  const ini = Math.floor(meta.y) * L.ancho + Math.floor(meta.x);
  D[ini] = 0;
  const cola = [ini];
  for (let q = 0; q < cola.length; q++) {
    const c = cola[q] % L.ancho, f = (cola[q] / L.ancho) | 0;
    for (const [dx, dy] of VECINOS) {
      const n = (f + dy) * L.ancho + c + dx;
      if (!transitable(g, c + dx, f + dy)) continue;
      if (dx && dy && (!transitable(g, c + dx, f) || !transitable(g, c, f + dy))) continue;
      const d = D[cola[q]] + (dx && dy ? 1.414 : 1);
      if (d < D[n] - 1e-4) { D[n] = d; cola.push(n); }
    }
  }
  return D;
}
const enCampo = (g, D, p) => D[Math.floor(p.y) * g.level.ancho + Math.floor(p.x)];
export function siguientePaso(g, D, p) {
  const c = Math.floor(p.x), f = Math.floor(p.y);
  let mejor = enCampo(g, D, p), r = null;
  for (const [dx, dy] of VECINOS) {
    if (!transitable(g, c + dx, f + dy)) continue;
    if (dx && dy && (!transitable(g, c + dx, f) || !transitable(g, c, f + dy))) continue;
    const d = D[(f + dy) * g.level.ancho + c + dx];
    if (d < mejor - 1e-4) { mejor = d; r = { x: c + dx + 0.5, y: f + dy + 0.5 }; }
  }
  return r;
}
// Dónde está lo que sigue (lo más cercano de lo que falta).
export function metas(g) {
  const s = g.fp, L = g.level, m = [];
  if (g.free) return m;
  if (!tiene(g, 'bolas')) m.push({ id: 'bolas', ...L.uno('1') });
  if (!tiene(g, 'bunuelos')) m.push({ id: 'bunuelos', ...L.uno('B') });
  if (!tiene(g, 'natilla')) m.push(s.pipu.pidio && !s.pipu.bufanda ? { id: 'bufanda', ...L.uno('V') } : { id: 'pipu', ...L.uno('P') });
  if (!tiene(g, 'nino')) m.push({ id: 'nino', ...L.uno('C') });
  else if (!s.nino && s.y > 19) m.unshift({ id: 'pesebre', x: L.uno('N').x, y: L.uno('N').y + 1 });
  if (!m.length && !tiene(g, 'estrella') && s.puerta) m.push({ id: 'estrella', ...L.uno('E') });
  if (!m.length && tiene(g, 'estrella')) m.push({ id: 'arbol', x: L.uno('A').x, y: L.uno('A').y - 2 });
  return m;
}
export function arya(g, dt) {
  const s = g.fp, a = s.arya;
  a.mimo = Math.max(0, a.mimo - dt);
  if (g.state === 'title') return true;
  if (g.ending && !g.free) { a.moving = false; a.sit = true; return true; }
  const lejos = dist(a, s);
  if (lejos > 5.5) a.vuelve = true;
  else if (lejos < 2) a.vuelve = false;
  // Meta actual: la conserva hasta cumplirla.
  const M = metas(g);
  if (!M.some((m) => m.id === s.meta?.id)) {
    const D = campo(g, s);
    s.meta = M.map((m) => ({ ...m, d: enCampo(g, D, m) })).sort((p, q) => p.d - q.d)[0] || null;
  }
  const sigue = a.vuelve || !s.meta;
  const punto = sigue ? s : s.meta;
  const clave = `${sigue ? 's' : s.meta.id}:${Math.floor(punto.x)},${Math.floor(punto.y)}`;
  if (s.campoDe !== clave) { s.campoDe = clave; s.campo = campo(g, punto); }
  const D = s.campo;
  const mia = enCampo(g, D, a), suya = enCampo(g, D, s);
  // Se adelanta unas casillas y la espera sentada.
  const parar = sigue ? lejos < 1.3 : dist(a, s.meta) < 0.95 || (suya - mia > 2.6 && lejos > 1.6);
  a.moving = false;
  if (!parar) {
    const n = siguientePaso(g, D, a);
    if (n) {
      const dx = n.x - a.x, dy = n.y - a.y, d = Math.hypot(dx, dy) || 1;
      const v = (lejos > 7 ? 7 : 3.9) * dt;
      a.x += (dx / d) * Math.min(v, d); a.y += (dy / d) * Math.min(v, d);
      const lado = Math.cos(s.a) * dy - Math.sin(s.a) * dx;
      if (Math.abs(lado) > 0.15) a.dir = lado > 0 ? 1 : -1;
      a.moving = true;
    }
  }
  a.sit = !a.moving;
  // Ladra si ella no la está viendo.
  a.ladra -= dt;
  const visible = Math.abs(ang(Math.atan2(a.y - s.y, a.x - s.x) - s.a)) < 0.6 && lejos < 6;
  if (a.ladra <= 0 && s.meta && !g.free && !visible && !g.bubbles.her) {
    a.ladra = 7;
    g.say('arya', TX(g).arya[(Math.random() * 3) | 0], 1.6);
    g.emit('bark');
  } else if (visible && a.ladra < 3) a.ladra = 3;
  return true;
}
function caminoOlor(g) {
  const L = g.level;
  if (!L.olor) {
    const D = campo(g, L.uno('B'));
    L.olor = [];
    for (let p = { x: 21.5, y: 9.5 }; p; p = siguientePaso(g, D, p)) L.olor.push(p);
  }
  return L.olor;
}

// ---------- Final ----------
function empezarFinal(g) {
  const s = g.fp, ar = g.level.uno('A');
  const a = Math.atan2(s.y - ar.y, s.x - ar.x);
  // Se acomoda a una distancia desde donde el árbol se ve completo.
  g.ending = { t: 0, done: {}, desde: { x: s.x, y: s.y, a: s.a }, sitio: { x: ar.x + Math.cos(a) * 3.1, y: ar.y + Math.sin(a) * 3.1 }, mira: ang(a + Math.PI) };
  g.state = 'ending';
  g.bubbles = {};
  s.vx = s.vy = s.bob = s.giro = 0;
  g.emit('endingStart');
}
// El punto donde aparece él, justo detrás de ella, y los demás en semicírculo.
export function lugar(g, adelante, lado) {
  const e = g.ending, a = e.mira + Math.PI;
  return { x: e.sitio.x + Math.cos(a) * adelante - Math.sin(a) * lado, y: e.sitio.y + Math.sin(a) * adelante + Math.cos(a) * lado };
}
export function ending(g, dt) {
  const e = g.ending, s = g.fp, T = TX(g).final, ar = g.level.uno('A');
  e.t += dt;
  if (e.regalo) regalo(g, dt);
  const at = (t, clave, fn) => { if (e.t >= t && !e.done[clave]) { e.done[clave] = true; fn(); } };
  const entre = (t0, t1) => suave(Math.max(0, Math.min(1, (e.t - t0) / (t1 - t0))));

  const k = entre(0, 1.6);
  s.x = e.desde.x + (e.sitio.x - e.desde.x) * k;
  s.y = e.desde.y + (e.sitio.y - e.desde.y) * k;
  // Mira arriba, pone la estrella, y luego se da la vuelta.
  e.baja = Math.min(0.17, (e.baja || 0) + (g.state === 'won' ? dt * 0.4 : 0));
  s.pitch = 0.68 * entre(1.4, 2.6) * (1 - entre(7.2, 8.4)) + 0.12 * entre(9.6, 11.4) - e.baja;
  s.a = ang(e.desde.a + ang(e.mira - e.desde.a) * k + Math.PI * entre(9.6, 11.4));

  at(1.6, 'pone', () => g.say('her', T.pone, 2.2));
  at(3, 'vuela', () => { s.estrella = 0; g.emit('estrella'); });
  if (s.estrella !== null && s.estrella < 1) {
    s.estrella = Math.min(1, s.estrella + dt / 1.6);
    if (Math.random() < dt * 40) parte(g, { tipo: 'chispa', ...posEstrella(g), vx: azar(0.2), vy: azar(0.2), vz: -0.3, t: 0.6, color: '#fff3a6' });
  }
  at(4.7, 'luz', () => {
    s.todo = true;
    s.faroles.fill(true);
    s.luz++;
    chispas(g, ar, 3.3, 60, '#fff3a6');
    g.emit('bigText');
  });
  at(7, 'llega', () => {
    s.him = { ...lugar(g, 1.9, 0), love: false };
    s.amigos = true;
    Object.assign(s.arya, lugar(g, 1.45, 0.62), { sit: true, dir: -1 });
  });
  at(8.2, 'llama', () => g.say('him', T.llama, 2.2));
  at(11.8, 'c1', () => g.say('him', T.confiesa1, 2.6));
  at(14.6, 'c2', () => g.say('him', T.confiesa2, 3.6));
  at(18.4, 'ella', () => g.say('her', T.ella, 3));
  at(21.6, 'love', () => {
    s.him.love = true;
    corazones(g, s.him, 0.5, 26);
    g.say('him', T.el, 3.6);
    g.emit('recuerdo', {});
  });
  if (s.him?.love) {
    const c = lugar(g, 1.45, 0);
    s.him.x += (c.x - s.him.x) * Math.min(1, dt * 1.6);
    s.him.y += (c.y - s.him.y) * Math.min(1, dt * 1.6);
    if (Math.random() < dt * 3) corazones(g, s.him, 0.6, 1);
  }
  at(25.6, 'carta', () => { e.letter = true; g.emit('letter'); });
  if (s.todo) {
    g.fxT -= dt;
    if (g.fxT <= 0) {
      g.fxT = 0.35 + Math.random() * 0.4;
      cohete(g);
      if (!e.letter && Math.random() < 0.5) g.emit('cohete');
    }
  }
}
// El regalo de verdad: se lo anuncia, ella cierra los ojos y el juego espera a oscuras.
export function despedida(g) {
  g.ending.regalo = { t: 0, n: 0, ojos: 0, abre: false }; // ojos: 0 abiertos, 1 cerrados
  g.bubbles = {};
  return true;
}
export const espera = (g) => { const r = g.state === 'ending' && g.ending?.regalo; return !!r && r.ojos >= 1 && r.t > 14 && !r.abre; };
function regalo(g, dt) {
  const r = g.ending.regalo, dice = TX(g).regalo.dice;
  r.t += dt;
  if (r.abre) {
    r.ojos = Math.max(0, r.ojos - dt / 1.4);
    if (r.ojos === 0) { g.ending.regalo = null; g.finish(); }
    return;
  }
  if (r.n < dice.length && r.t >= [0.8, 4.6, 8][r.n]) { g.say('him', dice[r.n], [3.6, 3.2, 3.6][r.n]); r.n++; }
  if (r.t > 9.6) r.ojos = Math.min(1, r.ojos + dt / 2.4);
}
// La estrella sube desde sus manos hasta la punta del árbol.
export const PUNTA = 3.28;
export function posEstrella(g) {
  const s = g.fp, ar = g.level.uno('A'), k = suave(s.estrella ?? 0);
  const x0 = s.x + Math.cos(s.a) * 0.8, y0 = s.y + Math.sin(s.a) * 0.8;
  return { x: x0 + (ar.x - x0) * k, y: y0 + (ar.y - y0) * k, z: 0.3 + (PUNTA - 0.3) * k + Math.sin(k * Math.PI) * 0.5 };
}
export function cartas(g) {
  const T = TX(g);
  return [...T.recuerdos.filter((_, i) => !g.fp.cuadros[i]).map((c) => ({ ...c, button: T.siguiente })), T.letter];
}

// ---------- Cámara y globos ----------
export const camera = () => ({ x: 0, y: 0 }); // el dibujo ya sale en coordenadas de pantalla
// Qué tan «lejos» queda la cámara: con números más bajos se ve más barrio (y todo más chiquito).
export const focal = (w, h) => Math.min(w * 0.54, h * 0.97);
export const horizonte = (g, h) => h * (0.5 + g.fp.pitch) + g.fp.bob * 1.6;
// Punto del mundo → pantalla (d < 0: detrás de ella).
export function proyectar(g, x, y, z) {
  const s = g.fp, { w, h } = g.view, F = focal(w, h);
  const dx = x - s.x, dy = y - s.y, c = Math.cos(s.a), n = Math.sin(s.a);
  const d = dx * c + dy * n, l = dy * c - dx * n;
  return { x: w / 2 + (l * F) / Math.max(0.05, d), y: horizonte(g, h) + ((OJO - z) * F) / Math.max(0.05, d), d, l };
}
export function speaker(g, who) {
  const s = g.fp, L = g.level, { w, h } = g.view;
  if (who === 'her') return { x: w / 2, y: h * 0.84 };
  const P = {
    arya: () => [s.arya.x, s.arya.y, 0.42], pipu: () => [s.pipu.x, L.uno('P').y, 0.55], chif: () => [L.uno('C').x, L.uno('C').y, 0.45],
    tiana: () => [L.uno('O').x, L.uno('O').y, 0.6], carino: () => [L.uno('R').x, L.uno('R').y, 0.6], him: () => (s.him ? [s.him.x, s.him.y, 0.78] : null),
  }[who]?.();
  if (!P) return null;
  const q = proyectar(g, ...P);
  if (q.d < 0.3 || q.x < 24 || q.x > w - 24) return { x: q.l < 0 ? 20 : w - 20, y: h * 0.5 }; // al borde, del lado donde está
  return { x: q.x, y: Math.max(h * 0.3, Math.min(h * 0.8, q.y)) };
}
export { ADENTRO, zonaDe };
