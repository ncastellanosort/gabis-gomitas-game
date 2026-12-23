// Dibujo del nivel 4: el cielo, los tejados que pasan, el trineo y la aurora.
import { hash2 } from '../level.js';
import { makeCanvas, fromRows } from '../sprites.js';
import { sky, snow, hatHer, hatHim, hatAt, antlersArya, LIGHTS } from './comun.js';
import { SLOT, ROOF, TERRACE, CHIMNEY, zoneAt, giftPath, chimneyX, landing } from './trineo-logica.js';

const HOUSE_W = 88, H = 208;
const GIFTS = [['#ff4d6d', '#ffd60a'], ['#52d273', '#ffffff'], ['#4d96ff', '#ffd60a'], ['#b06cff', '#ffd60a'], ['#ff9f1c', '#ffffff'], ['#fff7ea', '#ff4d6d']];
const GIFT = ['..yy.yy..', '.y..y..y.', 'rrrryrrrr', 'rrrryrrrr', 'yyyyyyyyy', 'rrrryrrrr', 'rrrryrrrr', 'rrrryrrrr'];
// Casas: paredes, sombra, tejado, puerta
const WALLS = [['#7d5a8c', '#694a78', '#4c3a66'], ['#8a5560', '#74454f', '#5a3350'], ['#5a6a9c', '#4b5987', '#38406e'], ['#8c7058', '#765d48', '#54403f']];
const HOMES = {
  chif: ['#c9603c', '#a84c2e', '#6e2f2a'], tiana: ['#e2cda6', '#c9b083', '#a87a72'], carino: ['#7fb4e0', '#649bcb', '#3c5aa0'],
  arya: ['#d98f4c', '#bd7638', '#8a4030'], final: ['#a34a5c', '#8a3a4c', '#5a2a48'],
};

let A = null; // arte pre-dibujado (una sola vez)
const art = () => (A ||= {
  gifts: GIFTS.map(([r, y], i) => fromRows(`regalo${i}`, GIFT, { r, y })),
  ghost: fromRows('regaloGris', GIFT, { r: '#5b4a6b', y: '#6b5a7b' }),
  plain: Array.from({ length: 8 }, (_, v) => house(WALLS[v % 4], 172 - (v % 3) * 6, v)),
  homes: Object.fromEntries(Object.keys(HOMES).map((k, i) => [k, house(HOMES[k], k === 'final' ? TERRACE : ROOF, i + 20, k)])),
  igloo: igloo(),
  bank: cloudBank(),
  puff: [puff(0), puff(1), puff(2)],
  mountains: mountains(),
  pines: [pine(0), pine(1)],
});

export function buildWorld() { return makeCanvas(1, 1); } // aquí todo se mueve: no hay capa fija
export const icon = (R, item, got) => (got ? art().gifts[item.color % 5] : art().ghost);

// ---------- Arte ----------
function disc(x, cx, cy, r, col) {
  x.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.floor(Math.sqrt(r * r - dy * dy));
    x.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
  }
}

// Una casa de frente con el tejado plano arriba (para que alguien se pare).
// `top` es la altura del tejado en el mundo; el canvas va de y = 0 a H.
function house([wall, shade, roof], top, seed, kind = '') {
  const W = kind === 'final' ? 196 : HOUSE_W;
  const c = makeCanvas(W + 8, H);
  const x = c.getContext('2d');
  const r = (col, px, py, w, h) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  const rows = 16, eave = top + rows;
  // paredes
  r(wall, 10, eave, W - 12, H - eave);
  r(shade, W - 8, eave, 6, H - eave);
  for (let y = eave + 5; y < H; y += 6) r(shade, 10, y, W - 12, 1);
  // tejado: trapecio con tejas
  const inset = kind === 'final' ? 6 : 16;
  for (let i = 0; i < rows; i++) {
    const k = Math.round(inset * (1 - i / rows)) + 2;
    r(i % 4 === 3 ? shade : roof, k, top + i, W + 4 - k * 2 + 2, 1);
  }
  // chimenea (solo en las casas con regalo)
  if (kind && kind !== 'final') {
    const cx = (c.width >> 1) + CHIMNEY.dx, cy = CHIMNEY.y;
    r('#8a4a42', cx - 8, cy, 16, top - cy + 4);
    for (let y = cy + 4; y < top + 3; y += 4) r('#6b3632', cx - 8, y, 16, 1);
    r('#a85c50', cx - 10, cy, 20, 4);
    r('#2a1a26', cx - 6, cy, 12, 2);
    r('#ffffff', cx - 11, cy - 2, 5, 3); r('#ffffff', cx + 6, cy - 2, 5, 3);
  }
  // nieve sobre el tejado y en el alero, con goticas
  const kk = inset + 1;
  r('#ffffff', kk, top - 2, W + 6 - kk * 2, 4);
  for (let px = kk; px < W + 5 - kk; px++) r('#ffffff', px, top + 2, 1, Math.floor(hash2(px >> 2, seed) * 4));
  for (let px = 1; px < W + 5; px++) {
    r('#eef3ff', px, eave - 1, 1, 3);
    if (hash2(px, seed + 3) > 0.8) r('#cfe2ff', px, eave + 2, 1, 2 + Math.floor(hash2(px, seed) * 3));
  }
  // ventanas prendidas (ya volvió la luz)
  const n = kind === 'final' ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const wx = 18 + i * ((W - 30) / n);
    const on = kind || hash2(i, seed) > 0.25;
    r('#3a2a48', Math.round(wx), eave + 9, 14, 13);
    r(on ? '#ffdf7a' : '#4a5080', Math.round(wx) + 1, eave + 10, 12, 11);
    if (on) r('#fff4c4', Math.round(wx) + 1, eave + 10, 5, 5);
    r('#3a2a48', Math.round(wx) + 6, eave + 10, 1, 11);
    r('#ffffff', Math.round(wx) - 1, eave + 22, 16, 2);
  }
  return c;
}

function igloo() {
  const c = makeCanvas(HOUSE_W + 8, H);
  const x = c.getContext('2d');
  const r = (col, px, py, w, h) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
  const mid = c.width >> 1, R0 = 46;
  for (let y = ROOF; y < H; y++) {
    const k = Math.min(1, (y - ROOF + 3) / R0);
    const hw = Math.round(20 + (R0 - 20) * Math.sqrt(1 - (1 - k) ** 2));
    r((y - ROOF) % 9 === 8 ? '#a9c6ea' : '#dcebff', mid - hw, y, hw * 2, 1);
    if ((y - ROOF) % 9 !== 8) for (let px = -hw + (Math.floor((y - ROOF) / 9) % 2 ? 6 : 13); px < hw; px += 14) r('#a9c6ea', mid + px, y, 1, 1);
    r('#f7fbff', mid - hw, y, 4, 1);
  }
  const cx = mid + CHIMNEY.dx, cy = CHIMNEY.y;
  r('#b9d4f2', cx - 8, cy, 16, ROOF - cy + 4); r('#8fb2dd', cx - 8, cy + 8, 16, 1);
  r('#dcebff', cx - 10, cy, 20, 4); r('#26345e', cx - 6, cy, 12, 2);
  r('#ffffff', mid - 22, ROOF - 2, 40, 3);
  disc(x, mid - 4, H - 4, 15, '#8fb2dd'); disc(x, mid - 4, H - 3, 11, '#ffdf7a');
  return c;
}

function cloudBank() { // franja de 192 px que se repite
  const c = makeCanvas(192, 60);
  const x = c.getContext('2d');
  const layer = (dy, col, k) => {
    for (let i = -1; i < 9; i++) {
      const j = (i + 8) % 8;
      const r = 12 + Math.floor(hash2(j, k) * 7);
      disc(x, i * 24 + Math.floor(hash2(j, k + 1) * 10), 24 + dy, r, col);
    }
    x.fillStyle = col; x.fillRect(0, 26 + dy, 192, 60);
  };
  layer(0, '#c9c3f2', 71); layer(6, '#e3dfff', 74); layer(14, '#f8f6ff', 77);
  return c;
}

function puff(v) { // nube que estorba: gris, con cachetes
  const c = makeCanvas(66, 34);
  const x = c.getContext('2d');
  const blobs = [[14, 20, 10], [28, 14, 13], [44, 17, 12], [54, 22, 8], [34, 22, 11]];
  blobs.forEach(([a, b, r]) => disc(x, a, b + 1, r, '#5c6390'));
  blobs.forEach(([a, b, r]) => disc(x, a, b - 1, r - 1, '#aab2d6'));
  blobs.forEach(([a, b, r]) => disc(x, a - 1, b - 3, Math.max(2, r - 4), '#cfd6f0'));
  x.fillStyle = '#3d4470'; // carita dormida
  const fx = 28 + v * 2;
  x.fillRect(fx, 17, 4, 1); x.fillRect(fx + 10, 17, 4, 1); x.fillRect(fx + 6, 21, 2, 1);
  x.fillStyle = '#f3a9bd'; x.fillRect(fx - 2, 19, 3, 2); x.fillRect(fx + 13, 19, 3, 2);
  return c;
}

function mountains() {
  const c = makeCanvas(512, 120);
  const x = c.getContext('2d');
  for (let px = 0; px < 512; px++) {
    const a = (px / 512) * Math.PI * 2;
    const y = Math.round(34 + Math.sin(a * 3) * 14 + Math.sin(a * 7 + 1) * 8 + Math.abs(((px % 64) - 32)) * 0.35);
    x.fillStyle = '#56639f'; x.fillRect(px, y, 1, 120);
    x.fillStyle = '#dfe6ff'; x.fillRect(px, y, 1, 5 + Math.floor(hash2(px >> 1, 5) * 6));
  }
  for (let px = 0; px < 512; px++) { // colina con lucecitas de la ciudad
    const a = (px / 512) * Math.PI * 2;
    const y = Math.round(74 + Math.sin(a * 2 + 2) * 8 + Math.sin(a * 5) * 3);
    x.fillStyle = '#39457f'; x.fillRect(px, y, 1, 120);
    if (hash2(px, 8) > 0.86) { x.fillStyle = hash2(px, 9) > 0.5 ? '#ffd98a' : '#ffb86b'; x.fillRect(px, y + 4 + Math.floor(hash2(px, 10) * 26), 1, 1); }
  }
  return c;
}

function pine(v) {
  const c = makeCanvas(26, 44);
  const x = c.getContext('2d');
  x.fillStyle = '#5b3d3a'; x.fillRect(11, 36, 4, 8);
  for (let y = 2; y < 38; y++) {
    const hw = Math.floor(1 + ((y - 2) % 12) * 0.55 + Math.floor((y - 2) / 12) * 2.6);
    x.fillStyle = '#2f7a5c'; x.fillRect(13 - hw, y, hw * 2, 1);
    x.fillStyle = '#eaf3ff'; x.fillRect(13 - hw, y, Math.max(1, hw >> 1), 1);
  }
  for (let i = 0; i < 7; i++) { x.fillStyle = LIGHTS[(i + v) % 5]; x.fillRect(7 + Math.floor(hash2(i, v) * 11), 10 + i * 4, 2, 2); }
  return c;
}

// ---------- Cuadro ----------
export function draw(R, g) {
  const a = art(), tr = g.tr, { ctx, w, h, cx, cy } = R, t = g.time;
  const wrap = (v, m) => ((v % m) + m) % m;
  sky(R);
  // estrellas y luna
  for (const st of R.stars) {
    if (Math.sin(t * 1.5 + st.ph) < -0.7) continue;
    ctx.fillStyle = '#ffffff';
    const px = Math.round(st.x * w), py = Math.round(st.y * h);
    if (st.big) R.spark(px, py, '#ffffff', false); else ctx.fillRect(px, py, 1, 1);
  }
  if (tr.aurora > 0.02) aurora(ctx, w, t, tr.aurora);
  const mx = Math.round(w * 0.74), my = 40;
  ctx.fillStyle = '#fff6d8'; ctx.globalAlpha = 0.12; R.disc(mx, my, 24); ctx.globalAlpha = 1; R.disc(mx, my, 15);
  ctx.fillStyle = '#ece0b8'; R.disc(mx - 5, my - 3, 3); R.disc(mx + 5, my + 5, 2); R.disc(mx + 4, my - 6, 1);

  const off = Math.floor(wrap(cx * 0.12, 512));
  for (let x = -off; x < w; x += 512) ctx.drawImage(a.mountains, x, 92 - Math.round(cy * 0.4) + Math.round(tr.aurora * 22));
  if (tr.storm > 0.02) { ctx.globalAlpha = tr.storm * 0.45; ctx.fillStyle = '#7f8dbd'; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; }

  // Los lotes: casas, pinos y, en la aurora, un mar de nubes.
  const s0 = Math.floor((cx - 120) / SLOT), s1 = Math.floor((cx + w + 120) / SLOT);
  const homeAt = new Map(tr.homes.map((o) => [o.slot, o]));
  const lateral = (s) => tr.final && Math.abs(s - tr.final.slot) === 1;
  for (let s = s0; s <= s1; s++) {
    const mid = s * SLOT + SLOT / 2, x = mid - cx;
    if (zoneAt(tr, mid) !== 2) {
      const p = a.pines[s & 1];
      ctx.drawImage(p, x - SLOT / 2 - 13, H - 44 - cy);
      if (!homeAt.has(s) && !lateral(s) && !(tr.final && s === tr.final.slot)) {
        const v = Math.floor(hash2(s, 41) * 8);
        ctx.drawImage(a.plain[v], x - 48, -cy);
        lights(R, x - 45, x + 43, 188 - (v % 3) * 6 - cy, t, s);
      }
    }
  }
  if (tr.final) {
    const x = tr.final.x - cx;
    if (x > -120 && x < w + 120) {
      ctx.drawImage(a.homes.final, x - 102, -cy);
      lights(R, x - 100, x + 98, TERRACE + 18 - cy, t, 3);
    }
  }
  for (const o of tr.homes) {
    const x = o.x - cx;
    if (x < -70 || x > w + 70) continue;
    ctx.drawImage(o.kind === 'pipu' ? a.igloo : a.homes[o.kind], x - 48, -cy);
    if (o.kind !== 'pipu') lights(R, x - 45, x + 43, ROOF + 18 - cy, t, o.slot);
  }
  // suelo nevado al fondo de la calle
  if (H - cy < h + 6) { ctx.fillStyle = '#e6edff'; ctx.fillRect(0, H - 5 - cy, w, h); }
  for (let s = Math.floor(cx / 192); s <= Math.floor((cx + w) / 192); s++) {
    for (const part of [0, 1]) { // medio trozo por lote, para que empiece justo en el borde
      const x0 = s * 192 + part * SLOT;
      if (zoneAt(tr, x0 + SLOT / 2) === 2) ctx.drawImage(a.bank, part * SLOT, 0, SLOT, 60, x0 - cx, 168 - cy, SLOT, 60);
    }
  }

  for (const o of tr.homes) resident(R, g, o, t);
  for (const r of tr.rings) ring(R, r, t);
  for (const o of tr.obs) obstacle(R, a, o, t);

  // Estrellitas
  g.hearts.forEach((s, i) => {
    if (s.collected) return;
    const x = Math.round(s.x - cx);
    if (x < -8 || x > w + 8) return;
    star(ctx, x, Math.round(s.y + Math.sin(t * 3 + i) * 1.5) - cy, Math.floor(t * 4 + i) % 5 === 0);
  });

  // Tormenta y ráfagas
  snow(R, t, { n: Math.round(60 + tr.storm * 130), wind: -12 - tr.storm * 150, speed: 1 + tr.storm * 1.3 });
  if (tr.storm > 0.3) {
    ctx.fillStyle = '#e6edff';
    for (let i = 0; i < 9; i++) {
      const x = Math.round(wrap(hash2(i, 81) * 500 - t * 420 - i * 90, w + 120)) - 60;
      ctx.globalAlpha = 0.35 * tr.storm;
      ctx.fillRect(x, Math.round(hash2(i, 82) * h - tr.gust * 8), 26 + (i % 3) * 14, 1);
    }
    ctx.globalAlpha = 1;
  }
  if (tr.turboT > 0) {
    ctx.fillStyle = '#c9fff0';
    for (let i = 0; i < 10; i++) ctx.fillRect(Math.round(wrap(i * 61 - t * 700, w + 60)) - 40, Math.round(hash2(i, 91) * h), 34, 1);
  }

  aim(R, g);
  for (const p of tr.gifts) {
    const s = a.gifts[p.color % 5];
    ctx.drawImage(s.c, Math.round(p.x) - 4 - cx, Math.round(p.y) - 4 - cy);
  }
  if (tr.final) finalScene(R, g, a);
  sleigh(R, g, a);
  if (g.ending && !g.free && g.ending.phase > 0) { // ya se bajó del trineo
    R.drawHer(g, { face: g.ending.open ? 5 : 3 });
    hatHer(R);
    finalGift(R, g, a);
  }
  R.drawParticles(g);
  pointer(R, g);
}

function aurora(ctx, w, t, k) {
  const C = [['#52ffc0', 16, 0.9], ['#6fd0ff', 34, 1.7], ['#c08cff', 4, 2.6]];
  C.forEach(([col, base, ph]) => {
    ctx.fillStyle = col;
    for (let x = 0; x < w; x += 3) {
      const y = base + Math.sin(x * 0.018 + t * 0.35 + ph) * 13 + Math.sin(x * 0.043 - t * 0.22 + ph * 2) * 6;
      const len = 40 + Math.sin(x * 0.11 + t * 0.8 + ph) * 13;
      ctx.globalAlpha = k * 0.10; ctx.fillRect(x, Math.round(y), 3, Math.round(len));
      ctx.globalAlpha = k * 0.14; ctx.fillRect(x, Math.round(y + len * 0.35), 3, Math.round(len * 0.5));
      ctx.globalAlpha = k * 0.22; ctx.fillRect(x, Math.round(y + len * 0.65), 3, Math.round(len * 0.24));
    }
  });
  ctx.globalAlpha = 1;
}

// Lucecitas de colores en el alero.
function lights(R, x0, x1, y, t, seed) {
  const { ctx } = R;
  for (let x = Math.round(x0), i = 0; x < x1; x += 7, i++) {
    const on = (Math.floor(t * 2) + i + seed) % 3 !== 0;
    ctx.fillStyle = LIGHTS[(i + seed) % LIGHTS.length];
    ctx.globalAlpha = on ? 1 : 0.45;
    ctx.fillRect(x, y + (i % 2), 2, 2);
    if (on) { ctx.globalAlpha = 0.22; ctx.fillRect(x - 1, y - 1 + (i % 2), 4, 4); }
  }
  ctx.globalAlpha = 1;
}

function resident(R, g, o, t) {
  const { ctx, cx, cy, w } = R;
  if (o.left) return; // corrió al siguiente tejado
  const x = Math.round(o.x - 16 - cx);
  if (x < -30 || x > w + 30) return;
  const S = R.S;
  const sp = o.kind === 'arya' ? null : o.kind === 'chif' ? (Math.floor(t * 4) % 2 ? S.chif : S.chifWag) : o.kind === 'pipu' ? S.pipu.awake : S[o.kind];
  const hop = Math.round(Math.abs(Math.sin(t * (o.done ? 7 : 4))) * (o.done ? 5 : 3));
  const top = ROOF - 2 - cy;
  if (sp) {
    const y = top - sp.h - hop;
    ctx.drawImage(sp.c, x - (sp.w >> 1), y);
    if (o.kind === 'chif') hatAt(R, x, y - 5); // la cara de Chif queda a la derecha del sprite
    else hatAt(R, x - 6, y - (o.kind === 'tiana' ? 1 : 4));
  } else { // la casita de Arya: un letrero con su huellita
    ctx.fillStyle = '#6e4535'; ctx.fillRect(x - 1, top - 9, 2, 9);
    ctx.fillStyle = '#e9b887'; ctx.fillRect(x - 11, top - 21, 22, 13);
    ctx.fillStyle = '#7a4b3a';
    ctx.fillRect(x - 3, top - 14, 6, 4); ctx.fillRect(x - 5, top - 17, 2, 2); ctx.fillRect(x - 1, top - 19, 2, 2); ctx.fillRect(x + 3, top - 17, 2, 2);
  }
  if (!o.done) { // humito y brillo en la chimenea que toca
    const gx = Math.round(chimneyX(o) - cx), gy = CHIMNEY.y - cy;
    ctx.fillStyle = '#fff3a6';
    ctx.globalAlpha = 0.16 + Math.sin(t * 5) * 0.05; R.disc(gx, gy, 17); ctx.globalAlpha = 0.25; R.disc(gx, gy, 9);
    ctx.globalAlpha = 1;
    const b = Math.floor(t * 4) % 2 * 2;
    ctx.fillStyle = '#2a1a3a'; for (let i = 0; i < 6; i++) ctx.fillRect(gx - 6 + i, gy - 18 + i + b, 13 - i * 2, 2);
    ctx.fillStyle = '#ffd60a'; for (let i = 0; i < 5; i++) ctx.fillRect(gx - 4 + i, gy - 17 + i + b, 9 - i * 2, 1);
  } else {
    const s = art().gifts[['chif', 'tiana', 'carino', 'pipu', 'arya'].indexOf(o.kind)];
    ctx.drawImage(s.c, x + (sp ? 9 : 13), top - 8);
  }
}

function star(ctx, x, y, bright) {
  ctx.fillStyle = bright ? '#ffffff' : '#ffd84a';
  ctx.fillRect(x, y - 4, 1, 9); ctx.fillRect(x - 4, y, 9, 1); ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillRect(x - 1, y - 2, 3, 5);
  ctx.fillStyle = '#fff8d0'; ctx.fillRect(x, y - 1, 1, 3); ctx.fillRect(x - 1, y, 3, 1);
}

function ring(R, r, t) {
  const { ctx, cx, cy, w } = R;
  const x = r.x - cx;
  if (x < -20 || x > w + 20) return;
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    ctx.fillStyle = r.hit ? '#5a6a9c' : (i + Math.floor(t * 12)) % 4 === 0 ? '#ffffff' : i % 2 ? '#52ffc0' : '#8fd3ff';
    ctx.fillRect(Math.round(x + Math.cos(a) * 9) - 1, Math.round(r.y - cy + Math.sin(a) * 23) - 1, 3, 3);
  }
}

function obstacle(R, a, o, t) {
  const { ctx, cx, cy, w } = R;
  const x = Math.round(o.x - cx);
  if (x < -50 || x > w + 50) return;
  const y = Math.round(o.y + Math.sin(t * 1.4 + o.v * 2) * 2) - cy;
  if (o.type === 'nube') {
    ctx.globalAlpha = o.hit ? 0.35 : 1;
    ctx.drawImage(a.puff[o.v % 3], x - 33, y - 17);
    ctx.globalAlpha = 1;
    return;
  }
  // cometa: rombo de colores con cola y pita hasta el tejado
  const sway = o.hit ? 30 : 0;
  ctx.fillStyle = '#cfd6f0';
  for (let i = 0; i < 40; i++) ctx.fillRect(x - Math.round(i * 0.8 + Math.sin(i / 7 + t) * 2), y + 10 + i * 2 + sway, 1, 1);
  for (let dy = -10; dy <= 10; dy++) {
    const hw = Math.round((10 - Math.abs(dy)) * 0.8);
    ctx.fillStyle = dy < 0 ? '#ff4d6d' : '#ffd60a'; ctx.fillRect(x - hw, y + dy + sway, hw, 1);
    ctx.fillStyle = dy < 0 ? '#4d96ff' : '#ff9f1c'; ctx.fillRect(x, y + dy + sway, hw + 1, 1);
  }
  for (let i = 0; i < 4; i++) { ctx.fillStyle = LIGHTS[i]; ctx.fillRect(x + 3 + i * 4, y + 12 + i * 3 + sway + Math.round(Math.sin(t * 6 + i) * 2), 4, 2); }
}

// Puntitos de dónde caería el regalo; verdes si va a dar en la chimenea.
function aim(R, g) {
  const o = g.tr.home;
  if (!o || o.done || g.state !== 'playing' || o.x - g.player.x > 200 || g.player.x > o.x + 20 || g.tr.gifts.length) return;
  const good = Math.abs(landing(g) - chimneyX(o)) < 13;
  const { ctx, cx, cy } = R;
  for (let k = 0.1; k < 1.2; k += 0.07) {
    const p = giftPath(g, k);
    if (p.y > CHIMNEY.y) break;
    const x = Math.round(p.x) - cx, y = Math.round(p.y) - cy;
    ctx.fillStyle = '#1b1f4a'; ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillStyle = good ? '#7dff6a' : '#ffd60a'; ctx.fillRect(x - 1, y - 1, 2, 2);
  }
}

// Flecha en el borde con quien espera el próximo regalo.
function pointer(R, g) {
  const o = g.tr.home;
  if (!o || g.state !== 'playing' || o.x - R.cx < R.w - 8) return;
  const { ctx, w, h } = R, S = R.S, t = g.time;
  const x = w - 30 + (Math.floor(t * 3) % 2), y = Math.round(h * 0.6);
  ctx.fillStyle = '#2a1a3a'; ctx.fillRect(x - 1, y - 13, 24, 26);
  ctx.fillStyle = '#fff7ea'; ctx.fillRect(x, y - 12, 22, 24);
  const sp = o.kind === 'pipu' ? S.pipu.awake : o.kind === 'arya' ? S.arya.stand : S[o.kind];
  const sw = Math.min(20, sp.w), sh = Math.min(22, sp.h);
  ctx.drawImage(sp.c, sp.w - sw, 0, sw, sh, x + 11 - (sw >> 1), y - (sh >> 1), sw, sh);
  ctx.fillStyle = '#ffd60a'; for (let i = 0; i < 5; i++) ctx.fillRect(x + 23 + i, y - 4 + i, 1, 9 - i * 2);
}

// ---------- El trineo ----------
function sleigh(R, g, a) {
  const { ctx, cx, cy } = R, tr = g.tr, t = g.time, S = R.S;
  const bob = tr.riding && !(g.ending && !g.free && g.ending.phase) ? Math.round(Math.sin(t * 5) * 1) : 0;
  const x = Math.round(tr.sled.x) - cx, y = Math.round(tr.sled.y) - cy + bob;
  const lean = Math.round(tr.tilt * 3);
  const r = (col, px, py, w, h) => { ctx.fillStyle = col; ctx.fillRect(x + px, y + py, w, h); };
  // riendas
  const ax = Math.round(g.arya.x) - cx - 2, ay = Math.round(g.arya.y) - cy - 5;
  ctx.fillStyle = '#c98f5a';
  for (let i = 0; i <= 22; i++) {
    const k = i / 22;
    ctx.fillRect(Math.round(x + 16 + (ax - x - 16) * k), Math.round(y - 9 + (ay - y + 9) * k + Math.sin(k * Math.PI) * 3), 1, 1);
  }
  // el costal de regalos, atrás
  const left = Math.max(0, 6 - g.count);
  if (!tr.him && left) {
    r('#7a4b3a', -21, -22, 13, 15); r('#a8744a', -20, -23, 11, 15); r('#c98f5a', -18, -21, 4, 9);
    for (let i = 0; i < Math.min(3, left - 1); i++) ctx.drawImage(a.gifts[(g.count + i) % 5].c, x - 23 + i * 5, y - 30 - (i % 2) * 2);
  }
  // pasajeros sentados: el trineo les tapa las piernas
  if (tr.him) {
    ctx.drawImage(S.him.torso.hold.c, x - 23, y - 21); ctx.drawImage(S.him.head.c, x - 23, y - 29); ctx.drawImage(S.him.faces.happy.c, x - 19, y - 24);
    R.heads.him = { x: x - 23, y: y - 29, w: 16, flip: false };
    hatHim(R);
  }
  if (tr.riding) {
    const hx = x - 8, hy = y - 32;
    const slow = tr.slowT > 0;
    ctx.drawImage(S.her.torso[slow ? 'fall' : g.player.reactT > 0 ? 'up' : 'idle'].c, hx, hy + 12);
    ctx.drawImage(S.her.head.c, hx, hy);
    ctx.drawImage(S.her.faces[slow ? 1 : g.player.reactT > 0 ? 4 : 3].c, hx + 5, hy + 6);
    if (!slow && t % 3.4 < 0.13) ctx.drawImage(S.her.blink.c, hx + 5, hy + 6);
    R.heads.her = { x: hx, y: hy, w: 16, flip: false };
    hatHer(R);
    // bufanda al viento
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 4 < 2 ? '#e8364f' : '#ffffff'; ctx.fillRect(hx + 4 - i, hy + 12 + Math.round(Math.sin(t * 10 + i * 0.7) * (i / 5)), 1, 2); }
    r('#e8364f', -4, -20, 8, 2);
  }
  // casco del trineo
  r('#8f1f36', -24, -13, 42, 9); r('#d9364c', -24, -14, 41, 8); r('#ff6f82', -22, -14, 38, 1);
  r('#d9364c', -27, -20, 6, 12); r('#ff6f82', -27, -20, 1, 11); // espaldar
  r('#d9364c', 15, -17 + lean, 4, 9); r('#d9364c', 18, -19 + lean, 4, 5); // trompa
  r('#ffd23f', -24, -10, 40, 1); r('#ffd23f', -28, -21, 7, 2); r('#ffd23f', 19, -20 + lean, 4, 2);
  for (let i = 0; i < 5; i++) r('#ffd23f', -19 + i * 8, -8, 2, 2);
  // patines
  r('#c98f5a', -18, -5, 2, 4); r('#c98f5a', 9, -5, 2, 4);
  r('#ffd23f', -26, -1, 46, 2); r('#ffd23f', 20, -3, 2, 3); r('#ffd23f', 22, -6, 2, 4);
  R.drawArya(g);
  antlersArya(R);
  const hd = R.heads.arya;
  if (hd) { ctx.fillStyle = '#ff3b4e'; ctx.fillRect(hd.x + 17, hd.y + 3, 2, 2); } // naricita roja
}

// ---------- El último tejado ----------
function finalScene(R, g) {
  if (g.npc.hidden) return;
  R.drawHim(g);
  hatHim(R);
}
function finalGift(R, g, a) {
  const e = g.ending;
  if (!e.gift) return;
  const { ctx, cx, cy } = R, t = g.time;
  const x = Math.round((g.player.x + g.npc.x) / 2) - cx, y = TERRACE - 2 - cy;
  if (!e.open) {
    ctx.drawImage(a.gifts[5].c, x - 4, y - 8);
    if (Math.floor(t * 3) % 2) R.spark(x + 5, y - 10, '#fff3a6', false);
    return;
  }
  ctx.fillStyle = '#fff3a6';
  for (const [r, al] of [[26, 0.12], [15, 0.18], [8, 0.3]]) { ctx.globalAlpha = al; R.disc(x, y - 12, r); }
  ctx.globalAlpha = 1;
  ctx.drawImage(a.gifts[5].c, 0, 2, 9, 6, x - 4, y - 6, 9, 6);
  const up = Math.min(1, Math.max(0, (e.t - 9) / 1.5));
  if (e.letter || up > 0) ctx.drawImage(R.S.envelope.c, x - 4, Math.round(y - 8 - up * 26 + Math.sin(t * 2.5) * 2));
}
