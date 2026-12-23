// Texturas del nivel 5 en primera persona. Cada una es una lista de píxeles (0xAABBGGRR)
// y otra que dice cuáles brillan solos (bombillos, ventanas prendidas). 24 px = 1 casilla.
import { hash2 } from '../level.js';
import { makeCanvas } from '../sprites.js';
import { MACIZAS } from '../levels/barrio.js';
import { LIGHTS, hatAt, antlersArya } from './comun.js';
import { foto } from './fotos.js';
import { arte } from './nochebuena-arte.js';

export const PX = 24;
const colores = {};
export const rgb = (c) => (colores[c] ??= (() => { const n = parseInt(c.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; })());

export class Tex {
  constructor(w, h) { this.w = w; this.h = h; this.px = new Uint32Array(w * h); this.em = new Uint8Array(w * h); }
  r(color, x, y, w = 1, h = 1, brilla = 0) {
    const c = rgb(color);
    for (let j = Math.max(0, y | 0); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x | 0); i < Math.min(this.w, x + w); i++) { this.px[j * this.w + i] = c; this.em[j * this.w + i] = brilla; }
    return this;
  }
  pon(c, x = 0, y = 0, brilla = 0) {
    const d = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer);
    for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) {
      const p = d[j * c.width + i], X = x + i, Y = y + j;
      if (p >>> 24 > 127 && X >= 0 && Y >= 0 && X < this.w && Y < this.h) { this.px[Y * this.w + X] = (p | 0xff000000) >>> 0; this.em[Y * this.w + X] = brilla; }
    }
    return this;
  }
}
const deCanvas = new WeakMap();
export function tex(c) { // sprite ya hecho → textura
  let t = deCanvas.get(c);
  if (!t) deCanvas.set(c, (t = new Tex(c.width, c.height).pon(c)));
  return t;
}

// ---------- Fachadas: 4 casillas de ancho, apagada y prendida ----------
const FACHADAS = [['#b5607a', '#8f4660', 1.7], ['#5f86b8', '#456a99', 2.1], ['#c99a56', '#a57a3d', 1.6], ['#6fa27c', '#528260', 2.3], ['#9a78b5', '#7b5c96', 1.9], ['#c77f5a', '#a36142', 1.8]];
export const ALTOS = FACHADAS.map((f) => f[2]);
function fachada(n, puerta, on) {
  const [col, som, alto] = FACHADAS[n];
  const W = PX * 4, H = Math.round(alto * PX);
  const T = new Tex(W, H);
  T.r(col, 0, 0, W, H);
  for (let y = 4; y < H; y += 4) T.r(som, 0, y, W, 1);
  T.r(som, 0, 0, 2, H).r(som, W - 2, 0, 2, H);
  T.r('#6d739f', 0, H - 4, W, 4).r('#f4f8ff', 0, H - 2, W, 2); // zócalo con nieve
  T.r('#8f4d66', 0, 0, W, 5).r('#f4f8ff', 0, 0, W, 3).r('#cfdaf2', 0, 3, W, 1);
  for (let x = 0; x < W; x += 5) T.r('#f4f8ff', x, 4, 1, 1 + (x % 3));
  const ventana = (x, y, s) => {
    const luz = on && s > 0.12;
    T.r('#f1e4dc', x - 1, y - 1, 13, 13).r(luz ? (s > 0.6 ? '#ffe9b0' : '#ffd98a') : '#27305c', x, y, 11, 11, luz ? 1 : 0);
    T.r(luz ? '#c98f5a' : '#f1e4dc', x + 5, y, 1, 11).r(luz ? '#c98f5a' : '#f1e4dc', x, y + 5, 11, 1);
    if (luz && s > 0.55) T.r('#2f9a55', x + 1, y + 6, 4, 5).r('#e8364f', x + 2, y + 8, 1, 1); // un arbolito adentro
    T.r('#f4f8ff', x - 2, y + 12, 15, 2);
  };
  for (let y = H - 23, f = 0; y > 8; y -= 20, f++) for (const x of [7, 30, 55, 78]) if (!(puerta && f === 0 && (x === 30 || x === 55))) ventana(x, y, hash2(x + n * 9, y + 3));
  if (puerta) {
    T.r('#4a2a3a', 39, H - 24, 18, 24).r('#7a3f35', 41, H - 22, 14, 22).r('#ffd23f', 52, H - 11, 1, 2);
    for (const [a, b, c, d] of [[45, 18, 6, 1], [44, 17, 1, 4], [51, 17, 1, 4], [45, 13, 6, 1]]) T.r('#2f9a55', a, H - b, c, d);
    T.r('#e8364f', 47, H - 14, 2, 2);
  }
  for (let i = 0; i < W; i += 5) { // bombillos del alero
    const y = 7 + Math.round(Math.sin(((i % 48) / 48) * Math.PI) * 3);
    T.r('#2a2140', i, y - 1, 5, 1).r(on ? LIGHTS[(i / 5) % 5] : '#4a4468', i + 1, y, 2, 2, on ? 1 : 0);
  }
  return T;
}

function interior(tipo, on) {
  const H = Math.round(1.1 * PX), T = new Tex(PX, H);
  if (tipo === 'casa') {
    T.r('#e8b9a8', 0, 0, PX, H);
    for (let x = 0; x < PX; x += 6) T.r('#dfa898', x, 0, 2, H);
    for (let i = 0; i < 4; i++) T.r('#f7dccb', 4 + (i % 2) * 12, 5 + i * 3, 1, 1);
    T.r('#f7ead8', 0, 0, PX, 2).r('#a8744a', 0, H - 8, PX, 8).r('#c08a5a', 0, H - 8, PX, 1);
    for (let x = 3; x < PX; x += 6) T.r('#8f5f3c', x, H - 7, 1, 6);
    T.r('#6e4535', 0, H - 1, PX, 1);
  } else if (tipo === 'cocina') {
    T.r('#ffe2a6', 0, 0, PX, H).r('#fff7ea', 0, 0, PX, 2);
    for (let y = H - 12; y < H; y += 4) for (let x = 0; x < PX; x += 4) T.r((x + y) % 8 ? '#e4f2ef' : '#9ccfc4', x, y, 3, 3);
    T.r('#c98f5a', 0, H - 13, PX, 1);
  } else {
    T.r('#6f7590', 0, 0, PX, H);
    for (let y = 0; y < H; y += 5) { T.r('#565c78', 0, y, PX, 1); for (let x = (y % 2) * 6; x < PX; x += 12) T.r('#565c78', x, y, 1, 5); }
    for (let k = 0; k < 3; k++) for (let x = 0; x < PX; x++) { // extensiones y más extensiones
      const y = 6 + k * 6 + Math.round(Math.sin((x / PX) * 6.283 + k * 2) * 2);
      T.r(['#2a2140', '#e8364f', '#2f9a55'][k], x, y);
      if (x % 5 === k) T.r(on ? LIGHTS[(x + k) % 5] : '#4a4468', x, y + 1, 2, 2, on ? 1 : 0);
    }
  }
  if (on && tipo !== 'garaje') for (let x = 0; x < PX; x += 4) T.r(LIGHTS[(x / 4) % 5], x + 1, 3 + (x % 8 ? 1 : 0), 1, 2, 1);
  return T;
}

function varios() {
  const tapia = new Tex(PX, PX);
  for (let y = 0; y < PX; y++) for (let x = 0; x < PX; x++) {
    const f = Math.floor(y / 5), raya = y % 5 === 4 || (x + (f % 2) * 4) % 8 === 7;
    tapia.r(raya ? '#4b4f78' : hash2(Math.floor((x + (f % 2) * 4) / 8), f) > 0.5 ? '#7c6f94' : '#6d6488', x, y);
  }
  tapia.r('#f4f8ff', 0, 0, PX, 3).r('#cfdaf2', 0, 3, PX, 1);
  const cerca = new Tex(PX, 10);
  cerca.r('#7a86b5', 0, 3, PX, 1).r('#7a86b5', 0, 7, PX, 1);
  for (let x = 1; x < PX; x += 6) cerca.r('#8f9bc8', x, 1, 2, 9).r('#f4f8ff', x, 0, 2, 1);
  const alto = Math.round(ALTOS[4] * PX);
  const porton = new Tex(PX, alto).pon(sacar(fachada(4, false, false), 48, PX));
  porton.r('#3b3550', 1, alto - 21, 22, 21);
  for (let y = alto - 20; y < alto; y += 4) porton.r('#a9adc6', 2, y, 20, 3).r('#8a8fae', 2, y + 2, 20, 1);
  porton.r('#3b3550', 9, alto - 6, 6, 2);
  return { tapia, cerca, porton };
}
function sacar(T, x0, w) { // un pedazo de textura como canvas
  const c = makeCanvas(w, T.h), x = c.getContext('2d'), im = x.createImageData(w, T.h), d = new Uint32Array(im.data.buffer);
  for (let y = 0; y < T.h; y++) for (let i = 0; i < w; i++) d[y * w + i] = T.px[y * T.w + x0 + i];
  x.putImageData(im, 0, 0);
  return c;
}

// ---------- El piso de todo el barrio, de una vez ----------
export const PISO = 16;
const manchas = (x, y) => { // ruido suave
  const c = Math.floor(x), f = Math.floor(y), u = (x - c) ** 2 * (3 - 2 * (x - c)), v = (y - f) ** 2 * (3 - 2 * (y - f));
  const a = hash2(c, f), b = hash2(c + 1, f), d = hash2(c, f + 1), e = hash2(c + 1, f + 1);
  return a + (b - a) * u + (d + (e - d) * u - a - (b - a) * u) * v;
};
function piso(L) {
  const T = new Tex(L.ancho * PISO, L.alto * PISO);
  for (let y = 0; y < T.h; y++) for (let x = 0; x < T.w; x++) {
    const ch = L.piso[(y / PISO) | 0][(x / PISO) | 0], n = hash2(x, y);
    let c;
    if (ch === '_') { const f = (y / 5) | 0; c = y % 5 === 4 || (x + f * 7) % 23 === 0 ? '#7d4c38' : f % 2 ? '#a36a4a' : '#96603f'; }
    else if (ch === '=') c = ((x >> 3) + (y >> 3)) % 2 ? '#f1e4d3' : '#d98f7a';
    else if (ch === 'D') c = '#8a5a44';
    else if (ch === 'X' || 'e'.includes(ch)) c = n > 0.8 ? '#5d6178' : '#666b84';
    else if (ch === '~') c = (x + y * 2) % 61 < 4 ? '#e6f7ff' : (x * 2 - y + 900) % 97 < 2 ? '#c4e8fb' : n > 0.96 ? '#d8f1ff' : hash2(x >> 4, y >> 4) > 0.5 ? '#9fd2f2' : '#94c8ec';
    else if (ch === '.') {
      const f = (y / 6) | 0, X = x + (f % 2) * 5;
      const nieve = manchas(x / 11, y / 11) * 0.55 + manchas(x / 29, y / 29) * 0.65 + n * 0.05 > 0.76;
      c = nieve ? (n > 0.9 ? '#dbe5f8' : '#f1f5ff') : y % 6 === 5 || X % 10 === 9 ? '#4b4f78' : hash2((X / 10) | 0, f) > 0.6 ? '#7a80aa' : '#6b719c';
    } else c = n > 0.94 ? '#d5e0f5' : hash2(x >> 2, y >> 2) > 0.86 ? '#e6edfb' : '#f7faff';
    T.r(c, x, y);
  }
  const E = L.uno('E'); // el garaje por dentro
  for (let y = 1; y < 5; y++) for (let x = 16; x < 21; x++) for (let k = 0; k < 40; k++) T.r('#5b607b', x * PISO + hash2(k, x) * PISO, y * PISO + hash2(x, k + y) * PISO);
  // Tapetes
  const tapete = (x, y, w, h, a, b) => { T.r(a, x * PISO, y * PISO, w * PISO, h * PISO).r(b, x * PISO + 2, y * PISO + 2, w * PISO - 4, 1).r(b, x * PISO + 2, (y + h) * PISO - 3, w * PISO - 4, 1); };
  tapete(7, 2, 3, 2, '#c2405a', '#ffe2a6'); tapete(1.5, 2.6, 2, 1.6, '#5f86b8', '#e6f0ff'); tapete(32, 3, 2.6, 2, '#2f8a5c', '#ffe2a6'); tapete(E.x - 1, E.y - 0.6, 2, 1.4, '#d99a1c', '#fff3a6');
  // El cable misterioso, con sus nudos
  for (let i = 1; i < L.cable.length; i++) {
    const [ax, ay] = L.cable[i - 1], [bx, by] = L.cable[i];
    for (let k = 0; k <= 60; k++) {
      const u = k / 60;
      T.r(k % 12 < 6 ? '#ff9f1c' : '#e07a12', (ax + (bx - ax) * u) * PISO + Math.sin(u * 9 + i) * 2, (ay + (by - ay) * u) * PISO, 2, 2);
    }
  }
  return T;
}

// ---------- Cielo: una vuelta completa ----------
export const CIELO_W = 1600, CIELO_H = 340;
function cielo() {
  const T = new Tex(CIELO_W, CIELO_H);
  const cols = ['#0f1438', '#141a45', '#1a2254', '#222c64', '#2c3874', '#394683', '#4a5692', '#5f69a2'];
  for (let y = 0; y < CIELO_H; y++) T.r(cols[Math.min(7, Math.floor((y / CIELO_H) * 8 + (y % 2) * 0.12))], 0, y, CIELO_W, 1);
  for (let i = 0; i < 520; i++) {
    const x = Math.floor(hash2(i, 31) * CIELO_W), y = Math.floor(hash2(i, 32) * CIELO_H * 0.86);
    T.r('#ffffff', x, y);
    if (hash2(i, 33) > 0.9) T.r('#cdd8f5', x - 1, y, 3, 1).r('#cdd8f5', x, y - 1, 1, 3).r('#ffffff', x, y);
  }
  const disco = (c, cx, cy, r) => { for (let d = -r; d <= r; d++) { const m = Math.floor(Math.sqrt(r * r - d * d)); T.r(c, cx - m, cy + d, m * 2 + 1, 1); } };
  const mx = 1020, my = 205; // luna, hacia el nororiente: se ve al salir de casa
  disco('#3a4684', mx, my, 27); disco('#fff7dc', mx, my, 18); disco('#efe2b8', mx - 6, my - 4, 4); disco('#efe2b8', mx + 6, my + 6, 3);
  for (let x = 0; x < CIELO_W; x++) {
    const a = (x / CIELO_W) * 6.28318;
    const y = Math.round(CIELO_H - 36 + 15 * Math.sin(a * 3 + 1) + 8 * Math.sin(a * 8 + 2) + 3 * Math.sin(a * 19));
    T.r('#2b3568', x, y, 1, CIELO_H - y).r('#aab6dd', x, y, 1, 3 + Math.floor(hash2(x, 3) * 3));
  }
  return T;
}

// ---------- Muñequitos y cosas ----------
const pintar = (w, h, fn) => { const c = makeCanvas(w, h), x = c.getContext('2d'); fn((col, ...a) => { x.fillStyle = col; x.fillRect(...a); }, x); return new Tex(w, h).pon(c); };

function farol(on) {
  const T = pintar(12, 36, (r) => {
    r('#2a2f55', 5, 8, 2, 28); r('#2a2f55', 3, 34, 6, 2); r('#2a2f55', 3, 1, 6, 2); r('#2a2f55', 2, 9, 8, 2); r('#fbfdff', 2, 0, 8, 1);
    r('#6a7199', 3, 3, 6, 6);
    r('#e8364f', 4, 11, 4, 2); r('#e8364f', 3, 13, 2, 3); r('#e8364f', 7, 13, 2, 3); // moño
  });
  return on ? T.r('#ffe9a6', 3, 3, 6, 6, 1).r('#ffffff', 5, 4, 2, 4, 1) : T;
}
function caja(abierta, letra) {
  return pintar(20, 18, (r) => {
    r('#a8744a', 1, 6, 18, 12); r('#c08a5a', 1, 6, 18, 2); r('#8a5a3a', 1, 16, 18, 2); r('#e6c79a', 8, 8, 4, 10);
    if (abierta) { r('#5a3a2a', 2, 5, 16, 3); r('#c08a5a', 0, 1, 2, 6); r('#c08a5a', 18, 1, 2, 6); }
    else { r('#c08a5a', 0, 4, 20, 3); r('#e6c79a', 8, 4, 4, 3); }
    if (letra === 1) { r('#e8364f', 3, 10, 4, 4); r('#ffd23f', 4, 9, 2, 1); } else if (letra === 2) { r('#2a2140', 3, 11, 4, 1); r('#2a2140', 6, 11, 1, 3); } else { r('#5f86b8', 3, 9, 2, 4); r('#5f86b8', 3, 12, 4, 2); }
  });
}
function mesa(S, con) {
  return pintar(30, 28, (r, x) => {
    r('#8a5a44', 3, 16, 3, 12); r('#8a5a44', 24, 16, 3, 12); r('#e8364f', 1, 13, 28, 6); r('#ffffff', 1, 18, 28, 1);
    for (let i = 2; i < 28; i += 4) r('#ffffff', i, 15, 2, 1);
    if (con) x.drawImage(S.objetos.bunuelos.c, 9, 2);
    else r('#ffffff', 9, 12, 12, 2);
  });
}
function chifEnredado(sp, vueltas) {
  return pintar(sp.w + 6, sp.h + 6, (r, x) => {
    x.drawImage(sp.c, 3, 6);
    for (let k = 0; k < vueltas; k++) for (let i = 0; i < sp.w + 2; i++) {
      const y = 7 + k * Math.max(3, Math.round((sp.h - 2) / 3)) + Math.round(Math.sin(i * 0.7 + k * 2) * 1.4);
      r('#2f9a55', i + 2, y, 1, 1);
      if (i % 4 === k) r(LIGHTS[(i + k) % 5], i + 2, y, 2, 2);
    }
  });
}
function gente(S, quien, { torso, legs = 'stand', face, gorro = true }) {
  const P = S[quien];
  const el = quien === 'him';
  return pintar(28, 34, (r, x) => {
    const y = el ? 6 : 8;
    if (el) {
      x.drawImage(P.legs[legs].c, 6, y + 20); x.drawImage(P.torso[torso].c, 6, y + 8); x.drawImage(P.head.c, 6, y); x.drawImage(P.faces[face].c, 10, y + 5);
    } else {
      x.drawImage(P.legs[legs].c, 6, y + 19); x.drawImage(P.torso[torso].c, 6, y + 12); x.drawImage(P.head.c, 6, y); x.drawImage(P.faces[face].c, 11, y + 6);
    }
    if (gorro) hatAt({ ctx: x }, 7, y - 4);
  });
}
function arya(S, frame, k) {
  return pintar(20, 18, (r, x) => { x.drawImage(S.arya[frame][k], 1, 18 - S.arya[frame].h); antlersArya({ ctx: x, heads: { arya: { x: 1, y: 18 - S.arya[frame].h, w: 18, flip: k === 'f' } } }); });
}
function conGorro(sp, dx, dy = -3) {
  return pintar(sp.w + 4, sp.h + 6, (r, x) => { x.drawImage(sp.c, 2, 6); hatAt({ ctx: x }, 2 + dx, 6 + dy); });
}

// ---------- Cosas pegadas a la pared ----------
function cuadro(nombre, S, config) {
  const f = foto(nombre, S, config);
  const T = new Tex(f.width + 10, f.height + 10);
  T.r('#8a5a22', 0, 0, T.w, T.h).r('#ffd23f', 1, 1, T.w - 2, T.h - 2).r('#d99a1c', 3, 3, T.w - 6, T.h - 6).pon(f, 5, 5, 1);
  for (let i = 0, p = 0; p < 2 * (T.w + T.h); i++, p += 9) { // bombillitos en el marco
    const x = p < T.w ? p : p < T.w + T.h ? T.w - 2 : p < 2 * T.w + T.h ? 2 * T.w + T.h - p : 0;
    const y = p < T.w ? 0 : p < T.w + T.h ? p - T.w : p < 2 * T.w + T.h ? T.h - 2 : 2 * (T.w + T.h) - p;
    T.r(LIGHTS[i % 5], x, y, 2, 2, 1);
  }
  return T;
}
function espejo(S, cara) {
  return new Tex(24, 40).r('#a8744a', 0, 0, 24, 40).r('#ffd23f', 1, 1, 22, 38).r('#bfe0f2', 2, 2, 20, 36).r('#d9f0fb', 4, 3, 3, 34)
    .pon(gente(S, 'her', { torso: 'idle', face: cara }).canvas(), -2, 5);
}
Tex.prototype.canvas = function canvas() { return sacar(this, 0, this.w); };

let A = null;
export function texturas(R, L) {
  if (A) return A;
  const S = R.S, N = arte(), config = R.config || {};
  const F = (puerta) => ALTOS.map((_, n) => [fachada(n, puerta, false), fachada(n, puerta, true)]);
  const luces = new Tex(N.arbol.width, N.arbol.height).pon(N.arbol);
  for (const [x, y, c] of N.arbol.bolas) luces.r(['#e8364f', '#ffd23f', '#4d96ff'][c], x - 1, y, 4, 3).r(['#e8364f', '#ffd23f', '#4d96ff'][c], x, y - 1, 2, 5).r('#ffffff', x, y);
  for (const [x, y, c] of N.arbol.luces) luces.r(LIGHTS[c], x - 1, y, 3, 2, 1).r('#ffffff', x, y, 1, 1, 1);
  const mueble = (n) => S.furniture[n] && tex(S.furniture[n].c);
  A = {
    ciegas: F(false), conPuerta: F(true), ...varios(),
    interior: Object.fromEntries(['casa', 'cocina', 'garaje'].map((k) => [k, [interior(k, false), interior(k, true)]])),
    piso: piso(L), cielo: cielo(),
    arbol: tex(N.arbol), arbolOn: luces, pinos: N.pinos.map(tex), establo: tex(N.establo), muneco: tex(N.muneco.c),
    farol: [farol(false), farol(true)], cajas: [1, 2, 3].map((n) => [caja(false, n), caja(true, n)]), mesa: [mesa(N, true), mesa(N, false)],
    vela: [tex(N.velitaOff.c), tex(N.velita.c)], objetos: Object.fromEntries(Object.entries(N.objetos).map(([k, s]) => [k, tex(s.c)])),
    bufanda: pintar(16, 8, (r) => { r('#4d96ff', 1, 2, 12, 4); r('#ffffff', 4, 2, 2, 4); r('#ffffff', 9, 2, 2, 4); r('#4d96ff', 11, 4, 4, 4); r('#2f62c0', 1, 5, 11, 1); }),
    chif: [3, 2, 1].map((n) => chifEnredado(S.chif, n)).concat(tex(S.chif.c)), chifAla: tex(S.chifWag.c),
    tiana: conGorro(S.tiana, 1), carino: conGorro(S.carino, 1), pipu: tex(S.pipu.awake.c),
    pipuBufanda: pintar(S.pipu.awake.w, S.pipu.awake.h, (r, x) => { x.drawImage(S.pipu.awake.c, 0, 0); const y = Math.round(S.pipu.awake.h * 0.42), w = S.pipu.awake.w; r('#4d96ff', 2, y, w - 4, 2); r('#ffffff', 5, y, 1, 2); r('#4d96ff', w - 6, y + 1, 2, 5); }),
    him: { waveA: gente(S, 'him', { torso: 'waveA', face: 'happy' }), waveB: gente(S, 'him', { torso: 'waveB', face: 'happy' }), hold: gente(S, 'him', { torso: 'hold', face: 'happy' }), love: gente(S, 'him', { torso: 'cheer', face: 'love' }) },
    arya: Object.fromEntries(['sit', 'stand', 'wag', 'run1', 'run2'].map((f) => [f, { c: arya(S, f, 'c'), f: arya(S, f, 'f') }])),
    corazon: S.hearts.map((h) => tex(h.c)),
    espejos: S.her.faces.map((_, i) => espejo(S, i)),
    cuadros: config.texts.barrio.recuerdos.map((q) => cuadro(q.foto, S, config)),
    mueble, regalo: ['#e8364f', '#4d96ff', '#52d273'].map((c) => pintar(16, 15, (r) => { r(c, 1, 5, 14, 10); r('#fff3a6', 7, 4, 2, 11); r('#fff3a6', 1, 8, 14, 1); r('#fff3a6', 4, 1, 3, 3); r('#fff3a6', 9, 1, 3, 3); })),
  };
  return A;
}
export const esMaciza = (ch) => MACIZAS.includes(ch);
