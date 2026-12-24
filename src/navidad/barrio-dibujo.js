// El barrio en primera persona: lanza un rayo por columna (como los juegos de los 90)
// y pinta píxel por píxel paredes, piso, techo, muñequitos y luces, con profundidad.
import { hash2 } from '../level.js';
import { makeCanvas } from '../sprites.js';
import { zonaDe } from '../levels/barrio.js';
import { snow, LIGHTS } from './comun.js';
import { dibujaCajita, dibujaLatido } from './barrio-regalo.js';
import { arte } from './nochebuena-arte.js';
import { texturas, tex, rgb, esMaciza, ALTOS, PX, PISO, CIELO_W, CIELO_H } from './barrio-arte.js';
import { OJO, focal, horizonte, proyectar, posEstrella, tiene, lugar, tramo, ang } from './barrio-logica.js';

export const icon = (R, o, got) => (got ? arte().objetos : arte().huecos)[o.kind];
export const buildWorld = (R, L) => texturas(R, L);

const TECHO = 1.1, DINTEL = 0.88, ESTILO = { a: 0, b: 2, e: 4 };
const NOCHE = [26, 34, 84];
const dentroDe = (ch) => ch === '_' || ch === '=' || ch === 'D' || ch === 'X' || ch === 'G';

// ---------- Mapa de luz: 4 muestras por casilla (fría = la noche; tibia = faroles y casas) ----------
const M = 4;
function mapaDeLuz(R, g) {
  const L = g.level, s = g.fp, W = L.ancho * M, H = L.alto * M;
  const firma = `${s.luz}|${s.zonas.map((z) => Math.round(z * 12)).join()}|${Math.round(s.arbol * 12)}`;
  if (R.luz?.firma === firma && R.luz.g === g) return R.luz;
  const F = new Float32Array(W * H), T = new Float32Array(W * H), D = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = (i + 0.5) / M, y = (j + 0.5) / M, d = dentroDe(L.en(x, y)) && !(L.en(x, y) === 'D');
    const z = s.zonas[enGaraje(x, y) ? 4 : zonaDe(x, y)], q = j * W + i;
    D[q] = d ? 1 : 0;
    F[q] = d ? 0.3 : 0.5 + 0.2 * z;
    T[q] = enGaraje(x, y) ? 0.45 : d ? 0.07 + 0.75 * z : 0.22 * z;
  }
  // Suaviza los cambios de zona al aire libre
  for (const A of [F, T]) for (let v = 0; v < 3; v++) for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
    const q = j * W + i;
    if (!D[q] && !D[q - 1] && !D[q + 1] && !D[q - W] && !D[q + W]) A[q] = (A[q] * 2 + A[q - 1] + A[q + 1] + A[q - W] + A[q + W]) / 6;
  }
  const foco = (p, r, k) => {
    const din = dentroDe(L.en(p.x, p.y)) ? 1 : 0;
    for (let j = Math.max(0, ((p.y - r) * M) | 0); j < Math.min(H, (p.y + r) * M); j++) for (let i = Math.max(0, ((p.x - r) * M) | 0); i < Math.min(W, (p.x + r) * M); i++) {
      const q = j * W + i, d = Math.hypot((i + 0.5) / M - p.x, (j + 0.5) / M - p.y) / r;
      if (d < 1 && D[q] === din) T[q] += k * (1 - d) * (1 - d);
    }
  };
  L.cosas.L.forEach((f, i) => s.faroles[i] && foco(f, 4.6, 1.15));
  L.cosas['*'].forEach((v, i) => s.velas[i] && foco(v, 2, 0.8));
  L.cuadros.forEach((c) => foco({ x: c.x + c.nx * 0.3, y: c.y + c.ny * 0.3 }, 1.9, 0.75));
  if (s.arbol > 0) foco(L.uno('A'), 9, 1.3 * s.arbol);
  if (s.nino) foco(L.uno('N'), 4, 1);
  return (R.luz = { firma, g, F, T, W, H });
}
const enGaraje = (x, y) => x > 15.5 && x < 21 && y > 0.9 && y < 6;

let ctx3 = null; // búferes del tamaño de la pantalla
function buferes(R) {
  const { w, h } = R;
  if (ctx3?.w === w && ctx3.h === h) return ctx3;
  const im = R.ctx.createImageData(w, h);
  return (ctx3 = { w, h, im, px: new Uint32Array(im.data.buffer), z: new Float32Array(w * h), centro: new Float32Array(w) });
}

export function draw(R, g) {
  const { w, h, level: L } = R;
  const s = g.fp, A = R.world, t = g.time;
  const B = buferes(R), { px, z, centro } = B;
  const Lz = mapaDeLuz(R, g);
  const F = focal(w, h), hor = horizonte(g, h);
  const co = Math.cos(s.a), se = Math.sin(s.a);
  z.fill(1e9);
  const titila = 1 + Math.sin(t * 9) * 0.025 + Math.sin(t * 23) * 0.02;
  for (let x = 0; x < w; x++) { const k = (x - w / 2) / (w * 0.5); centro[x] = (0.62 + 0.5 * Math.max(0, 1 - k * k * 1.5)) * titila; }
  const nieblaK = 0.055 - 0.03 * s.arbol;

  // Luz en un punto: deja en lr, lg, lb cuánto se multiplica cada color y en nb la niebla.
  let lr = 1, lg = 1, lb = 1, nb = 0;
  const luzEn = (x, y, d, cx) => {
    let i = (x * M) | 0, j = (y * M) | 0;
    i = i < 0 ? 0 : i >= Lz.W ? Lz.W - 1 : i; j = j < 0 ? 0 : j >= Lz.H ? Lz.H - 1 : j;
    const q = j * Lz.W + i, f = Lz.F[q], c = Lz.T[q] + (cx * 0.88) / (1 + d * d * 0.16);
    lr = f * 0.62 + c; lg = f * 0.74 + c * 0.86; lb = f * 1.12 + c * 0.6;
    const m = lr > lg ? (lr > lb ? lr : lb) : lg > lb ? lg : lb;
    if (m > 1.04) { const e = 1.04 / m; lr *= e; lg *= e; lb *= e; }
    nb = d < 2 ? 0 : 1 - Math.exp(-(d - 2) * nieblaK);
  };
  const tinta = (c, brilla) => {
    let r = c & 255, v = (c >> 8) & 255, a = (c >> 16) & 255;
    if (!brilla) { r *= lr; v *= lg; a *= lb; }
    const n = brilla ? nb * 0.45 : nb;
    r += (NOCHE[0] - r) * n; v += (NOCHE[1] - v) * n; a += (NOCHE[2] - a) * n;
    return (0xff000000 | ((a > 255 ? 255 : a) << 16) | ((v > 255 ? 255 : v) << 8) | (r > 255 ? 255 : r)) >>> 0;
  };

  // ---------- Cielo, piso y techo ----------
  const C = A.cielo, P = A.piso;
  const col0 = new Int32Array(w);
  for (let x = 0; x < w; x++) { let a = (s.a + Math.atan((x + 0.5 - w / 2) / F)) / (Math.PI * 2); a -= Math.floor(a); col0[x] = (a * CIELO_W) | 0; }
  for (let y = 0; y < h; y++) {
    const dy = y + 0.5 - hor, fila = y * w;
    if (dy <= 0.5) {
      const v = Math.max(0, Math.min(CIELO_H - 1, Math.round(CIELO_H + dy)));
      for (let x = 0; x < w; x++) px[fila + x] = C.px[v * CIELO_W + col0[x]];
      const d = ((TECHO - OJO) * F) / -dy;
      if (dy < -1 && d < 13) for (let x = 0; x < w; x++) {
        const k = (x + 0.5 - w / 2) / F, X = s.x + d * (co - se * k), Y = s.y + d * (se + co * k);
        const ch = L.en(X, Y);
        if (!(ch === '_' || ch === '=' || ch === 'D' || (ch === 'X' && s.puerta))) continue;
        luzEn(X, Y, d, centro[x]);
        px[fila + x] = tinta(rgb(((X * 3) | 0) % 3 === 0 ? '#7a5140' : '#c9a58a'), 0);
        z[fila + x] = d;
      }
    } else {
      const d = (OJO * F) / dy;
      for (let x = 0; x < w; x++) {
        const k = (x + 0.5 - w / 2) / F, X = s.x + d * (co - se * k), Y = s.y + d * (se + co * k);
        let i = (X * PISO) | 0, j = (Y * PISO) | 0;
        i = i < 0 ? 0 : i >= P.w ? P.w - 1 : i; j = j < 0 ? 0 : j >= P.h ? P.h - 1 : j;
        luzEn(X, Y, d, centro[x]);
        px[fila + x] = tinta(P.px[j * P.w + i], 0);
        z[fila + x] = d;
      }
    }
  }

  // ---------- Paredes ----------
  const decals = pegados(R, g);
  const franja = (x, d, z0, z1, T, u, altoTex, deco, uDeco) => {
    const yT = hor + ((OJO - z1) * F) / d, yB = hor + ((OJO - z0) * F) / d;
    const i = Math.min(T.w - 1, Math.max(0, (u * T.w) | 0));
    for (let y = Math.max(0, Math.ceil(yT - 0.5)); y < Math.min(h, yB); y++) {
      const q = y * w + x;
      if (z[q] <= d) continue;
      const alt = OJO - ((y + 0.5 - hor) * d) / F;
      let tx = T, ti = i, tj = (((altoTex - alt) / altoTex) * T.h) | 0;
      if (deco && uDeco >= deco.u0 && uDeco < deco.u1 && alt >= deco.z0 && alt < deco.z1) {
        const D = deco.tex, di = (((uDeco - deco.u0) / (deco.u1 - deco.u0)) * D.w) | 0, dj = (((deco.z1 - alt) / (deco.z1 - deco.z0)) * D.h) | 0;
        if (D.px[dj * D.w + di]) { tx = D; ti = di; tj = dj; }
      }
      tj = tj < 0 ? 0 : tj >= tx.h ? tx.h - 1 : tj;
      const c = tx.px[tj * tx.w + ti];
      if (!c) continue;
      px[q] = tinta(c, tx.em[tj * tx.w + ti]);
      z[q] = d;
    }
  };
  const abierta = (ch) => ch === 'D' || (ch === 'X' && s.puerta);
  for (let x = 0; x < w; x++) {
    const k = (x + 0.5 - w / 2) / F, rx = co - se * k, ry = se + co * k;
    let c = Math.floor(s.x), f = Math.floor(s.y);
    const sx = rx > 0 ? 1 : -1, sy = ry > 0 ? 1 : -1, ix = Math.abs(1 / rx), iy = Math.abs(1 / ry);
    let tx = (rx > 0 ? c + 1 - s.x : s.x - c) * ix, ty = (ry > 0 ? f + 1 - s.y : s.y - f) * iy;
    let antes = L.piso[f][c], cumbre = -9;
    for (let paso = 0; paso < 70; paso++) {
      let d, cara;
      if (tx < ty) { d = tx; tx += ix; c += sx; cara = sx > 0 ? 'o' : 'e'; } else { d = ty; ty += iy; f += sy; cara = sy > 0 ? 'n' : 's'; }
      if (c < 0 || f < 0 || c >= L.ancho || f >= L.alto) break;
      const ch = L.piso[f][c];
      d = Math.max(d, 0.02);
      const solida = esMaciza(ch) || (ch === 'X' && !s.puerta);
      const vert = cara === 'n' || cara === 's';
      const a = vert ? s.x + d * rx : s.y + d * ry; // coordenada a lo largo de la pared
      const espejo = cara === 'n' || cara === 'e';
      const local = a - Math.floor(a), uc = espejo ? 1 - local : local;
      const adentro = antes === '_' || antes === '=' || antes === 'D' || (antes === 'X' && s.puerta);
      const X = s.x + (d - 0.06) * rx, Y = s.y + (d - 0.06) * ry;
      if (solida) {
        if (adentro) {
          luzEn(X, Y, d, centro[x]);
          if (!vert) { lr *= 0.88; lg *= 0.88; lb *= 0.88; }
          const tipo = ch === 'e' || ch === 'X' ? 'garaje' : f < 7 && c >= 25 ? 'cocina' : 'casa';
          const on = tipo === 'garaje' ? 1 : s.zonas[tipo === 'casa' ? 0 : 1] > 0.5 ? 1 : 0;
          franja(x, d, 0, TECHO, A.interior[tipo][on], uc, TECHO, decals[`${c},${f},${cara}`], uc);
          break;
        }
        // Afuera: solo se pinta si asoma por encima de lo que ya hay delante.
        let T, alto, u = uc;
        if (ch === '+') { T = A.cerca; alto = 0.42; }
        else if (ch === 'k') { T = A.tapia; alto = 1; }
        else if (ch === 'X') { T = A.porton; alto = ALTOS[4]; }
        else {
          const m = vert ? c >> 2 : f >> 2;
          const n = ESTILO[ch] ?? Math.floor(hash2(m + ch.charCodeAt(0), vert ? f >> 2 : c >> 2) * 6);
          alto = ALTOS[n];
          const on = s.casas[tramo(c, f)] || s.zonas[zonaDe(X, Y)] > 0.15 + hash2(c >> 2, f >> 2) * 0.6 ? 1 : 0;
          T = (ch in ESTILO ? A.ciegas : A.conPuerta)[n][on];
          u = (a - m * 4) / 4;
          if (espejo) u = 1 - u;
        }
        const p = (alto - OJO) / d;
        if (p > cumbre) {
          luzEn(X, Y, d, centro[x]);
          if (!vert) { lr *= 0.86; lg *= 0.86; lb *= 0.86; }
          franja(x, d, 0, alto, T, u, alto, decals[`${c},${f},${cara}`], uc);
          cumbre = Math.max(cumbre, p);
        }
        if (alto > 1.4 && d > 0) { antes = ch; if (cumbre > 1.2) break; continue; }
      } else if (abierta(ch) !== abierta(antes) && !esMaciza(antes)) {
        // Dintel de una puerta: por fuera sube hasta el techo de la casa, por dentro hasta el cielo raso.
        const lado = abierta(ch) ? antes : ch, din = lado === '_' || lado === '=';
        const casa = c < 12 ? 'a' : c > 24 ? 'b' : 'e', alto = din ? TECHO : ALTOS[ESTILO[casa]];
        luzEn(X, Y, d, centro[x]);
        franja(x, d, DINTEL, alto, din ? A.interior[casa === 'a' ? 'casa' : casa === 'b' ? 'cocina' : 'garaje'][casa === 'e' || s.zonas[casa === 'a' ? 0 : 1] > 0.5 ? 1 : 0] : A.ciegas[ESTILO[casa]][s.zonas[casa === 'a' ? 0 : 1] > 0.5 ? 1 : 0], uc * (din ? 1 : 0.25), alto);
        if (!din) cumbre = Math.max(cumbre, (alto - OJO) / d);
      }
      antes = ch;
    }
  }

  // ---------- Muñequitos ----------
  // alto en casillas; z = a qué altura queda la base
  const sprite = (T, x, y, alto, o = {}) => {
    const p = proyectar(g, x, y, 0);
    if (p.d < 0.22 || p.d > 30) return;
    const esc = (alto * F) / p.d / T.h, an = T.w * esc, x0 = p.x - an / 2;
    const base = hor + ((OJO - (o.z || 0)) * F) / p.d, y0 = base - T.h * esc;
    if (x0 > w || x0 + an < 0 || y0 > h || base < 0) return;
    const d = p.d - (o.cerca || 0);
    luzEn(x, y, p.d, centro[Math.max(0, Math.min(w - 1, p.x | 0))]);
    const min = o.luz || 0;
    lr = Math.max(lr, min); lg = Math.max(lg, min); lb = Math.max(lb, min * 0.9);
    for (let X = Math.max(0, Math.ceil(x0 - 0.5)); X < Math.min(w, x0 + an - 0.5); X++) {
      let i = ((X + 0.5 - x0) / esc) | 0;
      if (o.flip) i = T.w - 1 - i;
      for (let Y = Math.max(0, Math.ceil(y0 - 0.5)); Y < Math.min(h, base - 0.5); Y++) {
        const q = Y * w + X;
        if (z[q] <= d) continue;
        const j = ((Y + 0.5 - y0) / esc) | 0;
        const U = o.on && j >= o.corte * T.h ? o.on : T, m = j * T.w + i, c = U.px[m];
        if (!c) continue;
        px[q] = tinta(c, U.em[m] && !(U.em[m] && o.titila && hash2(i >> 1, (j >> 1) + Math.floor(t * 2.5)) < 0.2));
        z[q] = d;
      }
    }
  };
  // Resplandor: suma luz sin tapar nada.
  const halo = (x, y, alt, r, color, fuerza) => {
    const p = proyectar(g, x, y, alt);
    if (p.d < 0.3) return;
    const R2 = (r * F) / p.d, cc = rgb(color), kr = cc & 255, kg = (cc >> 8) & 255, kb = (cc >> 16) & 255;
    for (let Y = Math.max(0, (p.y - R2) | 0); Y < Math.min(h, p.y + R2); Y++) for (let X = Math.max(0, (p.x - R2) | 0); X < Math.min(w, p.x + R2); X++) {
      const q = Y * w + X;
      if (z[q] < p.d - 0.3) continue;
      const k0 = 1 - Math.hypot(X - p.x, Y - p.y) / R2;
      if (k0 <= 0) continue;
      const k = (Math.ceil(k0 * 4) / 4) ** 2 * fuerza, c = px[q]; // en escalones, a tono con el pixel art
      const a = Math.min(255, (c & 255) + kr * k), b = Math.min(255, ((c >> 8) & 255) + kg * k), e = Math.min(255, ((c >> 16) & 255) + kb * k);
      px[q] = (0xff000000 | (e << 16) | (b << 8) | a) >>> 0;
    }
  };
  escena(R, g, A, sprite, halo);

  // Partículas
  for (const q of s.part) {
    const p = proyectar(g, q.x, q.y, q.z);
    if (p.d < 0.25) continue;
    if (q.tipo === 'corazon') { sprite(A.corazon[0], q.x, q.y, 0.075, { z: q.z, luz: 1.1 }); continue; }
    if (q.tipo !== 'olor' && q.t / q.max < 0.35 && Math.floor(t * 22) % 2) continue;
    const m = q.tipo === 'olor' ? 2 : Math.max(1, Math.min(4, Math.round(((q.tipo === 'cohete' ? 0.09 : 0.022) * F) / p.d)));
    const c = rgb(q.color), x0 = p.x | 0, y0 = p.y | 0;
    for (let Y = y0; Y < y0 + m; Y++) for (let X = x0; X < x0 + m; X++) if (X >= 0 && Y >= 0 && X < w && Y < h && z[Y * w + X] > p.d) px[Y * w + X] = c;
  }
  R.ctx.putImageData(B.im, 0, 0);

  if (!'_=X'.includes(L.en(s.x, s.y))) snow({ ctx: R.ctx, w, h, cx: s.a * 260, cy: -s.pitch * 120 }, t, { n: 60 });
  manos(R, g, A);
  const reg = g.ending?.regalo;
  if (reg) dibujaCajita(R, reg, t);
  if (reg?.ojos > 0) { parpados(R, reg.ojos); dibujaLatido(R, reg); }
}

// Los párpados bajan (con un par de parpadeos) hasta dejar todo oscuro.
function parpados(R, k) {
  const { ctx, w, h } = R;
  const c = k < 1 ? Math.min(1, Math.max(0, k + Math.sin(k * Math.PI * 4) * 0.14)) : 1;
  ctx.fillStyle = '#0d0818';
  if (c >= 0.995) { ctx.fillRect(0, 0, w, h); return; }
  for (let x = 0; x < w; x += 2) {
    const u = (x / w) * 2 - 1, borde = Math.round((h / 2) * Math.min(1, c * (1 + 0.5 * u * u) + 0.12 * c * (1 - c)));
    ctx.fillRect(x, 0, 2, borde);
    ctx.fillRect(x, h - borde, 2, borde);
  }
}

// Fotos, espejo y muebles pegados a la pared: «casilla,fila,cara».
function pegados(R, g) {
  const L = g.level, A = R.world, s = g.fp;
  if (!L.pegados) {
    const m = (L.pegados = {});
    const pon = (c, f, cara, T, z0, z1) => { if (T) { const an = Math.min(0.96, ((z1 - z0) * T.w) / T.h); m[`${c},${f},${cara}`] = { tex: T, u0: 0.5 - an / 2, u1: 0.5 + an / 2, z0, z1 }; } };
    L.cuadros.forEach((q, i) => pon(q.c, q.f, q.cara, A.cuadros[i], 0.2, 0.84));
    pon(L.espejo.c, L.espejo.f, L.espejo.cara, A.espejos[3], 0.1, 0.9);
    for (const [c, f, cara, n, z0, z1] of [
      [10, 0, 's', 'window', 0.36, 0.86], [2, 0, 's', 'window', 0.36, 0.86], [0, 3, 'e', 'shelf', 0.45, 0.72], [11, 2, 'o', 'clock', 0.55, 0.85],
      [26, 0, 's', 'fridge', 0, 0.92], [28, 0, 's', 'counter', 0, 0.45], [27, 0, 's', 'window', 0.4, 0.88], [33, 0, 's', 'window', 0.36, 0.86], [36, 3, 'o', 'shelf', 0.45, 0.72],
      [17, 0, 's', 'toolrack', 0.4, 0.85], [20, 0, 's', 'washer', 0, 0.5],
    ]) pon(c, f, cara, A.mueble(n), z0, z1);
  }
  L.pegados[`${L.espejo.c},${L.espejo.f},${L.espejo.cara}`].tex = A.espejos[g.mood];
  return L.pegados;
}

const U = 1 / 33; // un píxel de muñequito, en casillas
function escena(R, g, A, sprite, halo) {
  const s = g.fp, L = g.level, t = g.time;
  const per = (T, x, y, o) => sprite(T, x, y, T.h * U, o);
  L.cosas.T.forEach((p, i) => per(A.pinos[i % 2], p.x, p.y));
  L.cosas.M.forEach((p) => per(A.muneco, p.x, p.y, { z: 0 }));
  L.cosas.L.forEach((p, i) => {
    sprite(A.farol[s.faroles[i] ? 1 : 0], p.x, p.y, 1.1);
    if (s.faroles[i]) { halo(p.x, p.y, 0.93, 0.6, '#ffcf70', 0.4); }
  });
  const ar = L.uno('A');
  sprite(A.arbol, ar.x, ar.y, 3.3, { on: s.arbol > 0 ? A.arbolOn : null, corte: 1 - s.arbol, titila: true, luz: s.arbol * 0.9 });
  L.cosas['*'].forEach((p, i) => {
    sprite(A.vela[s.velas[i] ? 1 : 0], p.x, p.y, 0.2, { luz: s.velas[i] ? 1 : 0.55 });
    if (s.velas[i]) halo(p.x, p.y, 0.17, 0.3 + (Math.floor(t * 5 + i) % 2) * 0.03, '#ffb050', 0.5);
    else if (Math.floor(t * 1.5 + i * 0.7) % 3 === 0) halo(p.x, p.y, 0.24, 0.07, '#ffffff', 1.2);
  });
  // Casa: cajas y regalitos
  for (const n of [1, 2, 3]) { const p = L.uno(String(n)); per(A.cajas[n - 1][s.cajas[n] ? 1 : 0], p.x, p.y); }
  sprite(A.pinos[0], 10.45, 1.5, 0.95); sprite(A.regalo[0], 9.9, 1.35, 0.26); sprite(A.regalo[1], 10.3, 2.05, 0.22);
  sprite(A.pinos[1], 34.4, 1.5, 1); sprite(A.regalo[2], 33.8, 1.4, 0.25); sprite(A.regalo[0], 34.5, 2.1, 0.22);
  // Cocina
  const b = L.uno('B');
  sprite(A.mesa[tiene(g, 'bunuelos') ? 1 : 0], b.x, b.y, 0.62, { luz: 0.6 });
  if (!tiene(g, 'bunuelos')) halo(b.x, b.y, 0.5, 0.35, '#ffb050', 0.35);
  // Garaje
  const e = L.uno('E');
  if (!tiene(g, 'estrella')) {
    halo(e.x, e.y, 0.5, 0.55, '#ffd23f', 0.6);
    sprite(A.objetos.estrella, e.x, e.y, 0.34, { z: 0.34 + Math.sin(t * 2) * 0.03, luz: 1.2 });
  }
  if (!s.pipu.bufanda) { const v = L.uno('V'); halo(v.x, v.y, 0.15, 0.25, '#7fb4ff', 0.4); sprite(A.bufanda, v.x, v.y, 0.2, { luz: 0.9 }); }
  // Pesebre
  const n = L.uno('N');
  sprite(A.establo, n.x, n.y, 1.45);
  if (s.nino) { halo(n.x, n.y - 0.1, 0.35, 0.8, '#ffd98a', 0.5); sprite(A.objetos.nino, n.x, n.y, 0.24, { z: 0.16, cerca: 0.05, luz: 1.2 }); }
  // El elenco: en su sitio, o todos en la plaza para el final
  const T = L.uno('O'), C = L.uno('C'), K = L.uno('R');
  const en = (ad, la, q) => (s.amigos ? lugar(g, ad, la) : q);
  const brinco = (i) => (s.amigos ? Math.abs(Math.sin(t * 4 + i)) * 0.07 : 0);
  const pt = en(2.4, 1.5, T), pc = en(2.2, -0.85, C), pk = en(2.4, -1.6, K), pp = en(2.6, 0.95, { x: s.pipu.x, y: L.uno('P').y });
  per(A.tiana, pt.x, pt.y, { z: brinco(1), luz: 0.55 });
  per(s.chif >= 3 && Math.floor(t * 5) % 2 ? A.chifAla : A.chif[s.chif], pc.x, pc.y, { z: brinco(2), luz: 0.55 });
  per(A.carino, pk.x, pk.y, { z: brinco(3), luz: 0.6 });
  per(s.pipu.bufanda === 2 ? A.pipuBufanda : A.pipu, pp.x, pp.y, { z: brinco(4), luz: 0.55, flip: s.pipu.vx < 0 });
  const y = s.arya;
  const cuadroA = y.moving ? (Math.floor(t * 11) % 2 ? 'run1' : 'run2') : y.mimo > 0 ? (Math.floor(t * 12) % 2 ? 'wag' : 'stand') : 'sit';
  per(A.arya[cuadroA][y.dir < 0 ? 'f' : 'c'], y.x, y.y, { luz: 0.65, z: y.mimo > 0 ? Math.abs(Math.sin(t * 9)) * 0.06 : 0 });
  if (s.him) per(s.him.love ? A.him.love : g.ending?.t < 11.8 && !g.free ? A.him[Math.floor(t * 5) % 2 ? 'waveA' : 'waveB'] : A.him.hold, s.him.x, s.him.y, { luz: 0.95, z: s.him.love ? Math.abs(Math.sin(t * 5)) * 0.04 : 0 });
  // La estrella
  if (s.estrella !== null) {
    const q = posEstrella(g);
    halo(q.x, q.y, q.z, s.todo ? 1 : 0.4, '#ffe08a', 0.7);
    sprite(A.objetos.estrella, q.x, q.y, 0.42, { z: q.z - 0.21, luz: 1.2, cerca: 0.3 });
  }
}

// Su mano con el farolito, lo que acaba de encontrar y para dónde está Arya.
let mano = null;
function manos(R, g) {
  const { ctx, w, h } = R, s = g.fp, t = g.time;
  mano ||= (() => {
    const c = makeCanvas(30, 44), x = c.getContext('2d'), r = (col, ...a) => { x.fillStyle = col; x.fillRect(...a); };
    r('#3b2244', 9, 0, 2, 8); r('#d99a1c', 4, 7, 12, 2); r('#ffd23f', 5, 6, 10, 1);
    r('#e8364f', 3, 9, 14, 17); r('#ff8a5c', 5, 10, 10, 15); r('#ffe08a', 7, 12, 6, 11); r('#ffffff', 9, 15, 2, 5);
    for (const X of [3, 7, 12, 16]) r('#a81f3a', X, 9, 1, 17);
    r('#d99a1c', 4, 26, 12, 2); r('#ffd23f', 8, 28, 4, 2);
    r('#e0a57c', 8, 0, 6, 5); r('#c98a62', 8, 4, 6, 1); r('#e0a57c', 12, 2, 7, 6); r('#6f4022', 16, 5, 9, 9); r('#59331b', 16, 13, 9, 1); r('#e0a57c', 13, 6, 4, 3);
    return c;
  })();
  if (!(g.ending && !g.free)) {
    const e = Math.max(2, Math.round(h / 80));
    // En el teléfono acostado, el botón de caminar queda en esa esquina: el farolito se corre.
    const lado = window.innerWidth > window.innerHeight && document.body.classList.contains('touch') ? w * 0.84 : w;
    const x = Math.round(lado - 31 * e * 0.9 + Math.sin(s.andado * 3.7) * 3 - ang(s.giro) * 4), y = Math.round(h - 22 * e + Math.abs(s.bob) * 4 + Math.sin(t * 1.4));
    ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffcf70'; R.disc(x + 10 * e, y + 18 * e, Math.round(17 * e + Math.sin(t * 9))); R.disc(x + 10 * e, y + 18 * e, 11 * e); ctx.globalAlpha = 1;
    ctx.drawImage(mano, x, y, mano.width * e, mano.height * e);
  }
  if (s.muestra) {
    const k = s.muestra.t, sube = Math.min(1, k * 3), baja = Math.max(0, (k - 1.8) / 0.4);
    const sp = arte().objetos[s.muestra.kind], e = Math.max(3, Math.round(h / 45));
    const x = Math.round(w / 2 - (sp.w * e) / 2), y = Math.round(h * 0.62 + (1 - sube) * h * 0.4 + baja * h * 0.5 - (sp.h * e) / 2 + Math.sin(k * 5) * 2);
    ctx.globalAlpha = 0.18; ctx.fillStyle = '#fff3a6'; R.disc(w >> 1, y + ((sp.h * e) >> 1), sp.w * e * 0.8 | 0); R.disc(w >> 1, y + ((sp.h * e) >> 1), sp.w * e * 0.55 | 0); ctx.globalAlpha = 1;
    ctx.drawImage(sp.c, x, y, sp.w * e, sp.h * e);
    for (let i = 0; i < 5; i++) { const a = t * 2 + i * 1.257; R.spark(Math.round(w / 2 + Math.cos(a) * sp.w * e * 0.8), Math.round(y + (sp.h * e) / 2 + Math.sin(a) * sp.h * e * 0.7), LIGHTS[i], i % 2 === 0); }
  }
  // Huellita al borde: hacia dónde queda Arya cuando no se ve.
  if (g.state === 'playing' && !g.free && s.meta) {
    const p = proyectar(g, s.arya.x, s.arya.y, 0.2);
    if (p.d > 0 && p.x > 8 && p.x < w - 8) return;
    const der = p.l > 0, x = der ? w - 17 : 6, y = Math.round(h * 0.56 + Math.sin(t * 5) * 2), X = der ? 1 : -1;
    ctx.fillStyle = 'rgba(59,34,68,0.75)'; ctx.fillRect(x - 2, y - 3, 15, 14);
    ctx.fillStyle = '#ffb45e'; ctx.fillRect(x + 3, y + 4, 5, 4); ctx.fillRect(x + 1, y + 2, 2, 2); ctx.fillRect(x + 4, y, 2, 3); ctx.fillRect(x + 8, y + 2, 2, 2);
    ctx.fillStyle = '#ffffff'; const f = der ? x + 14 : x - 4;
    for (let i = 0; i < 3; i++) ctx.fillRect(f + X * i, y + 1 + i, 1, 7 - i * 2);
  }
}
export { tex };
