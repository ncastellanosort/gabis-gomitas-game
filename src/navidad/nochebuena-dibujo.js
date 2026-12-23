// Dibujo del nivel 5. R = Renderer; las piezas de arte están en nochebuena-arte.js.
import { TILE } from '../level.js';
import { makeCanvas } from '../sprites.js';
import { LIGHTS, SKY_XMAS, sky, snow, hatHer, hatHim, hatAt, antlersArya } from './comun.js';
import { arte, construir, VELA } from './nochebuena-arte.js';
import { CONFIG } from '../config.js';
import { foto } from './fotos.js';
import { posEstrella, FALLA_AGUANTA } from './nochebuena-logica.js';

export const buildWorld = (R, level) => construir(R, level);
export const icon = (R, o, got) => (got ? arte().objetos : arte().huecos)[o.kind];

const recuerdos = [];
const suave = (a, b, k) => a + (b - a) * k;

// Luz (0..1) del barrio en una x del mundo: pasa suave de una zona a la otra.
function luzEn(g, x) {
  const Z = g.level.zonas;
  const l = g.nb.zonas;
  let i = 0;
  while (i < Z.length - 1 && x >= Z[i + 1] * TILE) i++;
  const borde = 64;
  const ini = Z[i] * TILE, fin = i < Z.length - 1 ? Z[i + 1] * TILE : Infinity;
  if (i > 0 && x - ini < borde) return suave(l[i - 1], l[i], 0.5 + (x - ini) / borde / 2);
  if (fin - x < borde) return suave(l[i + 1], l[i], 0.5 + (fin - x) / borde / 2);
  return l[i];
}

export function draw(R, g) {
  const { ctx, w, h, cx, cy, level: L } = R;
  const S = arte();
  const nb = g.nb;
  const t = g.time;
  const W = R.world;
  const total = nb.zonas.reduce((a, b) => a + b, 0) / nb.zonas.length;
  const ver = (x, m = 20) => x > -m && x < w + m;

  // ---------- Cielo y fondo ----------
  sky(R, SKY_XMAS);
  for (const s of R.stars) {
    if (Math.sin(t * 1.5 + s.ph) < -0.6) continue;
    const px = Math.round(s.x * w), py = Math.round(s.y * h);
    if (s.big) R.spark(px, py, '#ffffff', false);
    else { ctx.fillStyle = '#ffffff'; ctx.fillRect(px, py, 1, 1); }
  }
  ctx.fillStyle = '#fff7dc'; R.disc(Math.round(w * 0.82), 26 - Math.round(cy * 0.05), 11);
  ctx.fillStyle = SKY_XMAS[1]; R.disc(Math.round(w * 0.82) + 5, 24 - Math.round(cy * 0.05), 9);
  const base = h - L.height;
  const cyMax = L.height - h;
  R.tiled(S.cerros, 0.12, base + Math.round((cyMax - cy) * 0.75));
  const yc = base + Math.round((cyMax - cy) * 0.55);
  R.tiled(S.ciudad, 0.3, yc);
  const off = Math.floor(cx * 0.3) % 512;
  ctx.fillStyle = VELA;
  for (let k = -off; k < w; k += 512) for (const [x, y, s] of S.ciudad.luces) {
    if (s < total * 0.8 && ver(x + k, 4)) ctx.fillRect(x + k, y + yc, 3, 4);
  }

  // ---------- Barrio ----------
  const wh = Math.min(h, L.height - cy);
  ctx.drawImage(W, cx, cy, w, wh, 0, 0, w, wh);
  if (wh < h) { ctx.fillStyle = '#4b4f78'; ctx.fillRect(0, wh, w, h - wh); }
  cable(R, L, g);
  const ax = L.arbol.x - cx;
  if (ver(ax, 70)) ctx.drawImage(S.arbol, ax - (S.arbol.width >> 1), L.arbol.y - cy - S.arbol.height + 1);
  for (const f of L.faroles) {
    const x = f.x - cx, y = f.y - cy;
    if (!ver(x)) continue;
    ctx.fillStyle = '#2a2f55'; ctx.fillRect(x - 1, y - 30, 2, 31); ctx.fillRect(x - 3, y - 1, 6, 2);
    ctx.fillRect(x - 3, y - 39, 6, 2); ctx.fillRect(x - 4, y - 31, 8, 2);
    ctx.fillStyle = '#6a7199'; ctx.fillRect(x - 3, y - 37, 6, 6);
    ctx.fillStyle = '#fbfdff'; ctx.fillRect(x - 4, y - 40, 8, 1);
  }
  nieveHonda(R, L, t);

  oscuridad(R, g);

  // ---------- Lo que brilla ----------
  W.ventanas.forEach((v) => {
    const x = v.x - cx;
    if (!ver(x) || nb.zonas[v.z] < 0.15 + v.s * 0.7) return;
    ctx.fillStyle = v.s > 0.6 ? '#ffe9b0' : VELA; ctx.fillRect(x, v.y - cy, 12, 12);
    ctx.fillStyle = '#c98f5a'; ctx.fillRect(x + 5, v.y - cy, 1, 12); ctx.fillRect(x, v.y - cy + 5, 12, 1);
    ctx.globalAlpha = 0.12; ctx.fillStyle = '#ffd98a'; R.disc(x + 6, v.y - cy + 6, 13); ctx.globalAlpha = 1;
  });
  W.bombillos.forEach((b, i) => {
    const x = b.x - cx;
    if (ver(x, 4)) bombillo(R, x, b.y - cy, b.c, nb.zonas[b.z] > 0.5, t, i);
  });
  L.ventanas.forEach((v, i) => ventana(R, g, v, i));
  L.thoughts.forEach((th, i) => guirnalda(R, g, th, i));
  for (const e of L.enchufes) enchufe(R, g, e);
  L.faroles.forEach((f, i) => {
    const x = f.x - cx, y = f.y - cy - 34;
    if (!nb.faroles[i] || !ver(x, 40)) return;
    ctx.fillStyle = '#ffe9a6';
    ctx.globalAlpha = 0.1; R.disc(x, y, 27 + (Math.floor(t * 3 + f.x) % 2));
    ctx.globalAlpha = 0.16; R.disc(x, y, 15);
    ctx.globalAlpha = 0.25; R.disc(x, y, 7);
    ctx.globalAlpha = 1; ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 2, 2, 4);
  });
  if (ver(ax, 70)) luzArbol(R, g, S, ax);
  pesebre(R, g, S);
  L.springs.forEach((s, i) => {
    const sp = R.S.spring[g.springAnim[i] > 0.18 ? 1 : 0];
    ctx.drawImage(sp.c, s.x - 8 - cx, s.base - sp.h - cy);
  });

  // Velitas: apagadas en el suelo; quedan prendidas al pasar.
  g.hearts.forEach((v, i) => {
    const x = Math.round(v.x) - cx, y = Math.round(v.y) + 8 - cy;
    if (!ver(x)) return;
    if (v.collected) {
      ctx.fillStyle = VELA; ctx.globalAlpha = 0.2; R.disc(x, y - 6, 9 + (Math.floor(t * 5 + i) % 2)); ctx.globalAlpha = 1;
    } else if (Math.floor(t * 1.6 + i * 0.7) % 4 === 0) R.spark(x, y - 9, '#ffffff', false);
    ctx.drawImage((v.collected ? S.velita : S.velitaOff).c, x - 2, y - 8);
  });
  g.gomitas.forEach((o, i) => {
    const x = o.x - cx;
    if (o.collected || !ver(x)) return;
    const y = Math.round(o.y + Math.sin(t * 2.6 + i * 1.3) * 3) - cy;
    const gl = R.S.glow[Math.floor(t * 3 + i) % 2];
    ctx.globalAlpha = 0.32; ctx.drawImage(gl, x - (gl.width >> 1), y - (gl.height >> 1)); ctx.globalAlpha = 1;
    const sp = S.objetos[o.kind];
    ctx.drawImage(sp.c, x - (sp.w >> 1), y - (sp.h >> 1));
    for (let k = 0; k < 3; k++) {
      const a = t * 2.2 + (k * Math.PI * 2) / 3 + i;
      if (Math.floor(t * 6 + k) % 3) R.spark(Math.round(x + Math.cos(a) * 13), Math.round(y + Math.sin(a) * 11), '#fff3a6', k === 0);
    }
  });

  // ---------- Personajes ----------
  R.drawArya(g); antlersArya(R);
  elenco(R, g);
  R.drawHim(g); hatHim(R);
  R.drawHer(g); hatHer(R);
  if (nb.estrella !== null) {
    const p = posEstrella(g);
    const sp = S.objetos.estrella;
    const x = Math.round(p.x) - cx, y = Math.round(p.y) - cy;
    ctx.fillStyle = '#fff3a6'; ctx.globalAlpha = nb.todo ? 0.3 : 0.18; R.disc(x, y, nb.todo ? 15 + (Math.floor(t * 3) % 2) : 9); ctx.globalAlpha = 1;
    ctx.drawImage(sp.c, x - 5, y - 5);
  }
  if (g.ending?.done?.love && !g.free) {
    const hb = R.S.heartBig;
    ctx.drawImage(hb.c, Math.round((g.player.x + g.npc.x) / 2) - 7 - cx, Math.round(g.player.y - 50 + Math.sin(t * 3) * 2) - cy);
  }
  R.drawParticles(g);
  snow(R, t, { n: 60, wind: -9 });
}

function bombillo(R, x, y, c, on, t, i) {
  const { ctx } = R;
  if (!on) { ctx.fillStyle = '#4a4f78'; ctx.fillRect(x, y, 2, 2); return; }
  const titila = Math.floor(t * 2 + i * 0.5) % 3 === 0;
  ctx.fillStyle = LIGHTS[c];
  if (!titila) { ctx.globalAlpha = 0.25; ctx.fillRect(x - 1, y - 1, 4, 4); ctx.globalAlpha = 1; }
  ctx.fillRect(x, y, 2, 2);
  if (!titila) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, 1, 1); }
}

// La noche encima de todo, más clara donde ya hay luz, con huecos en lo que alumbra.
function oscuridad(R, g) {
  const { w, h, cx, cy, level: L } = R;
  const nb = g.nb;
  const d = R.dark.getContext('2d');
  d.globalCompositeOperation = 'source-over';
  d.globalAlpha = 1;
  d.clearRect(0, 0, w, h);
  for (let x = -(cx % 8); x < w; x += 8) {
    d.fillStyle = `rgba(9, 11, 42, ${(0.68 - 0.46 * luzEn(g, x + cx + 4)).toFixed(3)})`;
    d.fillRect(x, 0, 8, h);
  }
  d.globalCompositeOperation = 'destination-out';
  d.fillStyle = '#000';
  const luz = (x, y, r, f = 1) => {
    x = Math.round(x - cx); y = Math.round(y - cy);
    if (x < -r || x > w + r || y < -r || y > h + r) return;
    d.globalAlpha = 0.22 * f; R.disc(x, y, r, d);
    d.globalAlpha = 0.3 * f; R.disc(x, y, Math.round(r * 0.75), d);
    d.globalAlpha = 0.45 * f; R.disc(x, y, Math.round(r * 0.5), d);
  };
  luz(g.player.x, g.player.y - 14, 46);
  L.faroles.forEach((f, i) => nb.faroles[i] && luz(f.x, f.y - 26, 52));
  L.ventanas.forEach((v, i) => luz(v.x, v.y - 14, nb.ventanas[i] ? 34 : 16));
  L.thoughts.forEach((th, i) => nb.guirnaldas[i].on && luz(th.x, th.y, 56, 0.7));
  g.gomitas.forEach((o) => !o.collected && luz(o.x, o.y, 20));
  g.hearts.forEach((v) => v.collected && luz(v.x, v.y, 18, 0.7));
  luz(L.arbol.x, L.arbol.y - 60, 40 + 50 * nb.arbol, 0.4 + 0.6 * nb.arbol);
  luz(L.establo.x, L.establo.y - 20, 40, nb.nino ? 1 : 0.6);
  d.globalAlpha = 1;
  R.ctx.drawImage(R.dark, 0, 0);
}

function cable(R, L, g) {
  const { ctx, cx, cy, w } = R;
  const y = 12 * TILE - cy;
  for (const [a, b] of L.cable) for (let x = Math.max(a, cx); x < Math.min(b, cx + w); x++) {
    const o = Math.round(Math.sin(x / 7) * 1.4);
    ctx.fillStyle = '#d9364c'; ctx.fillRect(x - cx, y - 3 + o, 1, 1);
    ctx.fillStyle = '#7d1f35'; ctx.fillRect(x - cx, y - 2 + o, 1, 1);
  }
}

// Huecos: nieve honda entre las casas y agua fría en el parque.
function nieveHonda(R, L, t) {
  const { ctx, cx, cy, w, h } = R;
  for (const [c0, c1] of L.pits) {
    const a = Math.max(0, c0 * TILE - cx), b = Math.min(w, (c1 + 1) * TILE - cx);
    if (a >= b) continue;
    const y = L.waterY - cy;
    const agua = c0 > 85;
    for (let x = a; x < b; x++) {
      const o = agua ? Math.round(Math.sin((x + cx) / 6 + t * 2)) : Math.round(Math.sin((x + cx) / 11) * 3 + Math.sin((x + cx) / 5));
      ctx.fillStyle = agua ? '#3f6fb8' : '#dfe8fa'; ctx.fillRect(x, y + o, 1, h - y);
      ctx.fillStyle = agua ? '#cfe9ff' : '#ffffff'; ctx.fillRect(x, y + o, 1, agua ? 1 : 3);
    }
  }
}

function guirnalda(R, g, th, i) {
  const { ctx, cx, cy, w } = R;
  const gu = g.nb.guirnaldas[i];
  const x0 = th.c0 * TILE - cx, x1 = (th.c1 + 1) * TILE - cx, y = th.y - cy;
  if (x1 < 0 || x0 > w) return;
  // La que hace mal contacto avisa parpadeando antes de apagarse.
  const avisa = gu.on && gu.t > FALLA_AGUANTA * 0.5 && Math.floor(g.time * 14) % 2;
  const on = gu.on && !avisa;
  for (let x = x0; x < x1; x++) {
    const o = gu.on ? Math.round(Math.sin(((x - x0) / 16) * Math.PI) ** 2) : Math.round(Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * 9);
    ctx.fillStyle = on ? '#3f9a68' : '#39406b'; ctx.fillRect(x, y + o, 1, 2);
    if (on) { ctx.globalAlpha = 0.22; ctx.fillStyle = '#ffe9a6'; ctx.fillRect(x, y - 1 + o, 1, 9); ctx.globalAlpha = 1; }
    if ((x - x0) % 8 === 4) {
      const c = Math.floor((x - x0) / 8) % LIGHTS.length;
      ctx.fillStyle = on ? LIGHTS[c] : '#565c8a'; ctx.fillRect(x - 1, y + 2 + o, 3, 4);
      if (on) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y + 2 + o, 1, 2); }
    }
  }
}

function enchufe(R, g, e) {
  const { ctx, cx, cy, w } = R;
  const x = e.x - cx, y = e.y - cy;
  if (x < -12 || x > w + 12) return;
  const on = g.nb.guirnaldas[e.i].on;
  ctx.fillStyle = '#2a2f55'; ctx.fillRect(x - 5, y - 13, 10, 13);
  ctx.fillStyle = '#e6ebfa'; ctx.fillRect(x - 4, y - 12, 8, 11);
  ctx.fillStyle = '#2a2f55'; ctx.fillRect(x - 2, y - 9, 1, 3); ctx.fillRect(x + 1, y - 9, 1, 3);
  ctx.fillStyle = on ? '#52d273' : Math.floor(g.time * 3) % 2 ? '#ff4d6d' : '#8a2b45'; ctx.fillRect(x - 1, y - 4, 2, 2);
  if (!on && !g.nb.dichos[`e${e.i}`] && Math.floor(g.time * 2.5) % 2) R.spark(x, y - 18, '#ffd60a', true);
}

// La foto de la carta, chiquita, asomada en la ventana.
function mini(f) {
  const c = makeCanvas(20, 17);
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = true;
  x.imageSmoothingQuality = 'high';
  x.drawImage(f, 17, 6, 78, 66, 0, 0, 20, 17);
  return c;
}

function ventana(R, g, v, i) {
  const { ctx, cx, cy, w } = R;
  const x = v.x - 10 - cx, y = v.y - 24 - cy;
  if (x < -24 || x > w + 4) return;
  if (g.nb.ventanas[i]) {
    recuerdos[i] ||= mini(foto(CONFIG.texts.nochebuena.recuerdos[i].foto, R.S, CONFIG));
    ctx.drawImage(recuerdos[i], x, y);
    ctx.fillStyle = VELA; ctx.globalAlpha = 0.16; R.disc(x + 10, y + 8, 21); ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = '#27305c'; ctx.fillRect(x, y, 20, 17);
    ctx.fillStyle = '#e8b45a'; ctx.globalAlpha = 0.25 + 0.15 * Math.sin(g.time * 3 + i); ctx.fillRect(x + 1, y + 1, 18, 15); ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#f1e4dc'; ctx.fillRect(x, y, 20, 1); ctx.fillRect(x, y + 16, 20, 1); ctx.fillRect(x, y, 1, 17); ctx.fillRect(x + 19, y, 1, 17);
  if (!g.nb.ventanas[i]) { ctx.fillRect(x + 9, y, 1, 17); ctx.fillRect(x, y + 8, 20, 1); }
}

function luzArbol(R, g, S, ax) {
  const { ctx, cy, level: L } = R;
  const k = g.nb.arbol, A = S.arbol;
  const x0 = ax - (A.width >> 1), y0 = L.arbol.y - cy - A.height + 1;
  if (k > 0) {
    ctx.fillStyle = '#ffe9a6'; ctx.globalAlpha = 0.07 * k; R.disc(ax, y0 + 74, 74); R.disc(ax, y0 + 74, 52); ctx.globalAlpha = 1;
  }
  // Las bolas ya colgadas cuando las lleva.
  if (g.gomitas[0].collected && k > 0) for (const [x, y, c] of A.bolas) {
    ctx.fillStyle = ['#e8364f', '#ffd23f', '#4d96ff'][c]; ctx.fillRect(x0 + x - 1, y0 + y, 4, 3); ctx.fillRect(x0 + x, y0 + y - 1, 2, 5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x0 + x, y0 + y, 1, 1);
  }
  A.luces.forEach(([x, y, c], i) => bombillo(R, x0 + x, y0 + y, c, k > 0 && 1 - y / A.height <= k, g.time, i));
}

function pesebre(R, g, S) {
  const { ctx, cx, cy, w, level: L } = R;
  const x = L.establo.x - cx, y = L.establo.y - cy;
  if (x < -50 || x > w + 50) return;
  const on = g.nb.nino;
  R.spark(x, y - 54, on ? '#fff3a6' : '#6a7199', true);
  if (on) {
    ctx.fillStyle = '#fff3a6'; ctx.globalAlpha = 0.16; R.disc(x, y - 12, 17); ctx.globalAlpha = 1;
    const sp = S.objetos.nino;
    ctx.drawImage(sp.c, x - 5, y - 21);
  }
}

function elenco(R, g) {
  const { ctx, cx, cy, w } = R;
  const t = g.time;
  const poner = (s, sp, dx, dy, hop = 0) => {
    const x = Math.round(s.x) - (sp.w >> 1) - cx, y = Math.round(s.y) - sp.h - cy + hop;
    if (x < -30 || x > w + 30) return false;
    const izq = s.facing < 0;
    ctx.drawImage(izq ? sp.f : sp.c, x, y);
    hatAt(R, x + (izq ? sp.w - dx - 13 : dx), y + dy, izq);
    return { x, y };
  };
  const s = g.suspects;
  const salto = g.nb.todo ? -Math.round(Math.abs(Math.sin(t * 6)) * 3) : 0;
  poner(s.pipu, R.S.pipu.awake, 1, -5, salto);
  poner(s.tiana, R.S.tiana, 1, -5, salto);
  poner(s.carino, R.S.carino, 1, -5, salto);
  const p = poner(s.chif, Math.floor(t * 4) % 2 ? R.S.chif : R.S.chifWag, 1, -5, salto);
  if (p && !g.nb.chif) { // enredado en el cable
    const sp = R.S.chif;
    for (let i = 0; i < 9; i++) {
      const x = p.x - 1 + i * ((sp.w + 1) / 8), y = p.y + sp.h - 9 + Math.round(Math.sin(i * 1.9) * 4);
      ctx.fillStyle = '#3f9a68'; ctx.fillRect(Math.round(x) - 1, y, 3, 1);
      ctx.fillStyle = Math.floor(t * 5 + i) % 4 ? '#565c8a' : LIGHTS[i % 5]; ctx.fillRect(Math.round(x), y + 1, 2, 2);
    }
  }
}
