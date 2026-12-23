// Arte del nivel 5: fachadas, árbol, pesebre, pinos y los iconos de los objetos.
import { hash2, TILE } from '../level.js';
import { fromRows, makeCanvas } from '../sprites.js';
import { LIGHTS } from './comun.js';

export const VELA = '#ffd98a';

const PAL = {
  k: '#4a2a3a', r: '#e8364f', R: '#a81f3a', p: '#ff9fb0', w: '#ffffff', W: '#d9e2f5', y: '#ffd23f', Y: '#d99a1c', l: '#fff3a6',
  o: '#e29a3c', O: '#b06a22', c: '#f6dfae', C: '#e0bd80', s: '#e6b48a', b: '#4d96ff', B: '#2f62c0', n: '#8a4b25', g: '#52d273', G: '#2f9a55',
};
const OBJETOS = {
  bolas: ['...yy.......', '..rrrr......', '.rprrrr.....', '.rrrrrrgg...', '.rrrrRgyyg..', '..rrRgggggg.', '...bbgwgggG.', '..bbbgggggG.', '.bwbbbgggG..', '.bbbbb.GG...', '..bbB.......'],
  bunuelos: ['....oooo....', '...olloooo..', '...oloooOo..', '...ooooOOo..', '..oooOOooo..', '.olloooolloo', '.oloooOolooO', '.ooooOOoooOO', '.wwwwwwwwwww', '..WWWWWWWWW.', '...WWWWWWW..'],
  natilla: ['.....nn.....', '....nnn.....', '...cccccc...', '..cclcnccc..', '..cccnccCc..', '..cnccccCC..', '..ccccnCCC..', '.wwwwwwwwww.', 'wwwwwwwwwwww', '.WWWWWWWWWW.', '..WWWWWWWW..'],
  nino: ['...yyyyy....', '..y.....y...', '....sss.....', '...sksks....', '...sssss....', '..wwwwwww...', '..wbwwwbw...', '..wwbwbww...', '..wwwbwww...', 'YyYyYyYyYy..', '.YYyYyYYY...'],
  estrella: ['.....y......', '.....y......', '....yly.....', '....yly.....', 'yyyylllyyyy.', '.yyllllyyY..', '..yylllyY...', '..yyylyyY...', '.yyyY.YyyY..', '.yyY...YyY..', '.Y.......Y..'],
};
const VELITA = ['..l..', '.lyl.', '..y..', '.www.', '.wpw.', '.www.', '.wpw.', 'WWWWW'];
const VELITA_OFF = ['.....', '.....', '..k..', '.www.', '.wpw.', '.www.', '.wpw.', 'WWWWW'];
const MUNECO = ['....kkkkk...', '....kkkkk...', '..kkkkkkkkk.', '....wwwww...', '...wwkwkww..', '...wwwoOww..', '...wwwwwww..', '..rrrrrrrr..', '..wwrrwwww..', '.wwwrwwwwww.', '.wwwwwkwwwW.', '.wwwwwwwwwW.', '.wwwwwkwwWW.', '..wwwwwwWW..'];

let S = null;
export function arte() {
  if (S) return S;
  const gris = Object.fromEntries(Object.keys(PAL).map((k) => [k, '#5b4a6b']));
  const mapa = (pal) => Object.fromEntries(Object.entries(OBJETOS).map(([k, r]) => [k, fromRows(`nb.${k}`, r, pal)]));
  return (S = {
    objetos: mapa(PAL),
    huecos: mapa(gris),
    velita: fromRows('nb.velita', VELITA, PAL),
    velitaOff: fromRows('nb.velitaOff', VELITA_OFF, PAL),
    muneco: fromRows('nb.muneco', MUNECO, PAL),
    pinos: [pino(26, 40), pino(32, 52)],
    arbol: arbol(),
    establo: establo(),
    buhardilla: buhardilla(),
    cerros: cerros(),
    ciudad: ciudad(),
  });
}

function pino(w, h, bolas = false) {
  const c = makeCanvas(w, h);
  const x = c.getContext('2d');
  const m = w >> 1;
  x.fillStyle = '#5a3a30'; x.fillRect(m - 2, h - 7, 4, 7);
  const alto = h - 6, capas = Math.max(3, Math.round(h / 17));
  for (let k = capas - 1; k >= 0; k--) {
    const y0 = Math.round((alto / (capas + 0.6)) * k * 0.92);
    const y1 = Math.round((alto / capas) * (k + 1));
    const half = (w / 2 - 1) * ((k + 1) / capas) ** 0.85;
    for (let y = y0; y < y1; y++) {
      const f = (y - y0) / (y1 - y0);
      const r = Math.max(1, Math.round(half * (0.16 + 0.84 * f)));
      for (let px = -r; px <= r; px++) {
        const n = hash2(px + 60, y);
        let col = n > 0.8 ? '#3f9a68' : n < 0.18 ? '#1f6147' : '#2c7d57';
        if (px > r * 0.45) col = n > 0.6 ? '#246b4c' : '#1f6147';
        if (y >= y1 - 2 - ((px + 60) % 4 === 0 ? 1 : 0)) col = '#f4f8ff'; // nieve en la punta de las ramas
        if (y === y1 - 1 && (px + 60) % 3 === 0) continue;
        if (bolas && n > 0.985) col = '#f4f8ff';
        x.fillStyle = col;
        x.fillRect(m + px, y, 1, 1);
      }
    }
  }
  return c;
}

// El árbol de la plaza y la lista de sus bombillos (relativos al canvas).
function arbol() {
  const w = 104, h = 130;
  const c = pino(w, h, true);
  const x = c.getContext('2d');
  c.luces = [];
  c.bolas = [];
  const alto = h - 6;
  for (let v = 0; v < 7; v++) { // guirnaldas en curva
    const y0 = 20 + v * 15;
    const half = 5 + v * 6.4;
    const n = 4 + v * 2;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const px = Math.round(w / 2 - half + half * 2 * k);
      const py = Math.round(y0 + Math.sin(k * Math.PI) * 5);
      if (py > alto - 3) continue;
      if (i % 3 === 1 && v > 0) c.bolas.push([px, py + 3, (i + v) % 3]);
      else c.luces.push([px, py, (i + v * 2) % LIGHTS.length]);
    }
  }
  x.fillStyle = '#7a4b3a'; x.fillRect(w / 2 - 9, h - 8, 18, 8); // matera
  x.fillStyle = '#a8744a'; x.fillRect(w / 2 - 10, h - 9, 20, 2);
  return c;
}

// Casita del pesebre: techo de paja, dos figuras y la cuna.
function establo() {
  const c = makeCanvas(76, 58);
  const x = c.getContext('2d');
  const r = (col, ...a) => { x.fillStyle = col; x.fillRect(...a); };
  r('#4a2f2a', 8, 24, 60, 34);
  for (let i = 0; i < 60; i += 6) r('#583a32', 8 + i, 24, 1, 34);
  r('#8a5a44', 6, 20, 5, 38); r('#8a5a44', 65, 20, 5, 38);
  r('#a87458', 6, 20, 1, 38); r('#a87458', 65, 20, 1, 38);
  for (let y = 0; y < 18; y++) {
    const half = 6 + y * 1.9;
    for (let px = -Math.round(half); px <= half; px++) r(hash2(px + 50, y) > 0.65 ? '#e6c57a' : hash2(px, y + 7) > 0.8 ? '#a87b36' : '#cfa552', 38 + px, 6 + y, 1, 1);
    if (y < 5) r('#f4f8ff', Math.round(38 - half), 6 + y, Math.round(half * 2) + 1, 1);
  }
  r('#e6c57a', 9, 55, 58, 3); // paja
  for (let i = 0; i < 58; i += 3) r('#a87b36', 9 + i, 55 + (i % 2), 1, 2);
  const persona = (px, manto, tunica) => {
    r(manto, px, 34, 9, 6); r(manto, px - 1, 39, 11, 17);
    r('#c98f5a', px + 2, 36, 5, 5); r('#2a1a1a', px + 3, 38, 1, 1); r('#2a1a1a', px + 5, 38, 1, 1);
    r(tunica, px + 2, 42, 5, 14);
  };
  persona(20, '#4d74c9', '#f3e9f0');
  persona(48, '#8a5a34', '#d8c39a');
  r('#4a2f2a', 50, 41, 5, 2); // barba
  r('#8a5a44', 32, 49, 13, 2); r('#8a5a44', 34, 51, 2, 6); r('#8a5a44', 41, 51, 2, 6);
  r('#e6c57a', 32, 47, 13, 2);
  return c;
}

// Buhardilla de las ventanas secretas (la ventana va aparte: apagada o con el recuerdo).
function buhardilla() {
  const c = makeCanvas(44, 46);
  const x = c.getContext('2d');
  const r = (col, ...a) => { x.fillStyle = col; x.fillRect(...a); };
  r('#8d6f9e', 5, 16, 34, 30);
  for (let y = 19; y < 46; y += 4) r('#7d608e', 5, y, 34, 1);
  for (let y = 0; y < 17; y++) {
    const half = 2 + y * 1.2;
    r('#6a3f5a', Math.round(22 - half), y, Math.round(half * 2), 1);
    if (y < 11) r('#f4f8ff', Math.round(22 - half), y, Math.round(half * 2), 1);
  }
  r('#f4f8ff', 1, 15, 42, 3); r('#d5e0f5', 1, 17, 42, 1);
  r('#5a3550', 10, 20, 24, 21); r('#f4f8ff', 9, 41, 26, 2);
  return c;
}

function cerros() {
  const c = makeCanvas(512, 240);
  const x = c.getContext('2d');
  for (let px = 0; px < 512; px++) {
    const a = (px / 512) * Math.PI * 2;
    const y = Math.round(120 + 20 * Math.sin(a * 2 + 1) + 9 * Math.sin(a * 5 + 2) + 4 * Math.sin(a * 11));
    x.fillStyle = '#2b3568'; x.fillRect(px, y, 1, 240 - y);
    x.fillStyle = '#c3cdec'; x.fillRect(px, y, 1, 3 + Math.floor(hash2(px, 3) * 3));
  }
  return c;
}

// Silueta del barrio al fondo, con sus ventanitas (luces: se prenden con el progreso).
function ciudad() {
  const c = makeCanvas(512, 240);
  const x = c.getContext('2d');
  c.luces = [];
  let px = 0;
  for (let i = 0; px < 512; i++) {
    const w = Math.min(512 - px, 24 + Math.floor(hash2(i, 41) * 20));
    const top = 128 + Math.floor(hash2(i, 42) * 30);
    x.fillStyle = i % 2 ? '#1c2350' : '#20285a'; x.fillRect(px, top, w, 240);
    for (let k = 0; k < 8; k++) { x.fillStyle = '#1a2049'; x.fillRect(px + k, top - k, w - k * 2, 1); }
    x.fillStyle = '#aab6dd'; x.fillRect(px + 7, top - 8, Math.max(2, w - 14), 1); x.fillRect(px - 1, top, w + 2, 1);
    for (let wy = top + 7; wy < 200; wy += 11) for (let wx = px + 5; wx < px + w - 5; wx += 9) if (hash2(wx, wy) > 0.35) c.luces.push([wx, wy, hash2(wy, wx)]);
    px += w;
  }
  return c;
}

const FACHADAS = [['#b5607a', '#8f4660'], ['#5f86b8', '#456a99'], ['#c99a56', '#a57a3d'], ['#6fa27c', '#528260'], ['#9a78b5', '#7b5c96'], ['#c77f5a', '#a36142']];

// Fachada de una casa apoyada en y; anota sus ventanas y los bombillos del alero.
export function fachada(x, out, x0, y, w, h, n, zona) {
  const [col, som] = FACHADAS[n % FACHADAS.length];
  const r = (cc, ...a) => { x.fillStyle = cc; x.fillRect(...a); };
  const top = y - h;
  r(col, x0, top, w, h);
  for (let yy = top + 5; yy < y; yy += 5) r(som, x0, yy, w, 1);
  r(som, x0 + w - 4, top, 4, h);
  for (let k = 0; k < 16; k++) { // techo de dos aguas con nieve
    const a = x0 - 4 + k * 1.6;
    r(k > 10 ? '#7a4058' : '#8f4d66', Math.round(a), top - 1 - k, Math.round(w + 8 - k * 3.2), 1);
    if (k > 3) r('#f4f8ff', Math.round(a), top - 1 - k, Math.round(w + 8 - k * 3.2), 1);
  }
  r('#f4f8ff', x0 - 5, top - 2, w + 10, 3); r('#cfdaf2', x0 - 5, top + 1, w + 10, 1);
  for (let k = 0; k < w + 8; k += 7) r('#f4f8ff', x0 - 4 + k, top + 1, 1, 2 + (k % 3)); // chupones de hielo
  const puerta = x0 + Math.floor(w / 2) - 7;
  r('#4a2a3a', puerta - 1, y - 27, 16, 27); r('#7a3f35', puerta, y - 26, 14, 26); r('#ffd23f', puerta + 11, y - 13, 1, 2);
  r('#2f9a55', puerta + 4, y - 22, 6, 1); r('#2f9a55', puerta + 3, y - 21, 1, 4); r('#2f9a55', puerta + 10, y - 21, 1, 4); r('#2f9a55', puerta + 4, y - 17, 6, 1); r('#e8364f', puerta + 6, y - 18, 2, 2); // corona
  const vent = (vx, vy) => {
    r('#f1e4dc', vx - 2, vy - 2, 16, 16); r('#27305c', vx, vy, 12, 12); r('#f1e4dc', vx + 5, vy, 1, 12); r('#f1e4dc', vx, vy + 5, 12, 1);
    r('#f4f8ff', vx - 3, vy + 13, 18, 2);
    out.ventanas.push({ x: vx, y: vy, z: zona, s: hash2(vx, vy) });
  };
  for (let vy = y - 26; vy > top + 6; vy -= 26) for (const vx of [x0 + 8, x0 + w - 22]) vent(vx, vy);
  if (h > 44) vent(x0 + Math.floor(w / 2) - 6, y - 52);
  for (let k = 0; k <= w + 4; k += 6) out.bombillos.push({ x: x0 - 2 + k, y: top + 4 + Math.round(Math.sin((k / (w + 4)) * Math.PI) * 4), c: (k / 6) % LIGHTS.length, z: zona });
}

const enRango = (c, a, b) => c >= a && c <= b;

// Capa fija del mundo. En el canvas quedan las listas de lo que después se prende.
export function construir(R, L) {
  const c = makeCanvas(L.width, L.height);
  const x = c.getContext('2d');
  c.ventanas = [];
  c.bombillos = [];
  const G = 12 * TILE;
  const casa = (col, w, h, n, z) => fachada(x, c, col * TILE, G, w, h, n, z);
  casa(1, 66, 58, 0, 0); casa(6.5, 74, 46, 1, 0); casa(16, 70, 62, 2, 0); casa(21, 72, 56, 3, 0); casa(29.5, 84, 60, 4, 0);
  casa(120.5, 68, 52, 5, 3); casa(131, 74, 58, 1, 3);
  casa(150, 76, 60, 2, 4); casa(156, 72, 52, 0, 4); casa(177, 78, 60, 3, 4); casa(183.5, 76, 54, 4, 4);
  const S = arte();
  for (const a of L.adornos) {
    if (a.type === 'pino') { const p = S.pinos[Math.floor(a.x / 16) % 2]; x.drawImage(p, a.x - (p.width >> 1), a.y - p.height + 1); }
    else x.drawImage(S.muneco.c, a.x - 6, a.y - 13);
  }
  // Cerca del parque
  for (let px = 87 * TILE; px < 118 * TILE; px += 7) {
    if (px > 106 * TILE && px < 109 * TILE) continue;
    x.fillStyle = '#5b678f'; x.fillRect(px, G - 13, 2, 13);
    x.fillRect(px, G - 10, 7, 1); x.fillRect(px, G - 5, 7, 1);
    x.fillStyle = '#f4f8ff'; x.fillRect(px, G - 14, 2, 2);
  }
  x.drawImage(S.establo, L.establo.x - 38, G - 57);
  for (const v of L.ventanas) x.drawImage(S.buhardilla, v.x - 22, v.y - 46);
  for (let r = 0; r < L.rows; r++) for (let col = 0; col < L.cols; col++) {
    const t = L.tileAt(col, r);
    if (t === 1) suelo(x, L, col, r, c);
    else if (t === 2) toldo(x, L, col, r);
  }
  return c;
}

function suelo(x, L, col, row, out) {
  const up = row > 0 && L.tileAt(col, row - 1) === 1;
  const lf = col === 0 || L.tileAt(col - 1, row) === 1, rt = col === L.cols - 1 || L.tileAt(col + 1, row) === 1;
  const x0 = col * TILE, y0 = row * TILE;
  const cx = x0 + 8;
  const hielo = cx >= L.hielo[0] && cx < L.hielo[1] && row >= 12;
  let topRow = row;
  while (topRow > 0 && L.tileAt(col, topRow - 1) === 1) topRow--;
  const edificio = topRow < 11 && enRango(col, 40, 83);
  const n = Math.floor(col / 6.6) % FACHADAS.length;
  for (let py = 0; py < TILE; py++) for (let px = 0; px < TILE; px++) {
    const wx = x0 + px, wy = y0 + py;
    let k;
    if (hielo) {
      const d = wy - 12 * TILE;
      k = d < 1 ? '#ffffff' : d < 3 ? '#d8f1ff' : (wx + wy * 2) % 41 < 3 && d < 16 ? '#e6f7ff' : d < 18 ? '#a9d8f5' : d < 30 ? '#7fb8e4' : '#5f98cc';
      if ((!lf && px === 0) || (!rt && px === 15)) k = '#d8f1ff';
    } else if (edificio) {
      const fila = Math.floor(wy / 5);
      k = wy % 5 === 4 || (wx + (fila % 2) * 5) % 10 === 9 ? FACHADAS[n][1] : FACHADAS[n][0];
      if ((!lf && px < 2) || (!rt && px > 13)) k = '#5a3a52';
    } else {
      const piedra = hash2(Math.floor((wx + (Math.floor(wy / 6) % 2) * 5) / 10), Math.floor(wy / 6));
      k = wy % 6 === 5 || (wx + (Math.floor(wy / 6) % 2) * 5) % 10 === 9 ? '#4b4f78' : piedra > 0.6 ? '#6d739f' : '#626893';
      if ((!lf && px === 0) || (!rt && px === 15)) k = '#3d4168';
    }
    if (!up && !hielo) { // nieve encima
      const hondo = 4 + [0, 1, 2, 2, 1, 0, 0, 1][wx % 8];
      if (py === 0 && ((!lf && px === 0) || (!rt && px === 15))) continue;
      if (py < hondo - 1) k = hash2(wx, wy) > 0.93 ? '#e3ecfb' : '#fbfdff';
      else if (py < hondo + 1) k = '#c6d3ef';
    }
    x.fillStyle = k;
    x.fillRect(wx, wy, 1, 1);
  }
  // Ventanas de los edificios de los tejados
  if (edificio && row === topRow + 2 && (col - 40) % 3 === 1 && lf && rt) {
    x.fillStyle = '#f1e4dc'; x.fillRect(x0 + 1, y0 - 1, 14, 16);
    x.fillStyle = '#27305c'; x.fillRect(x0 + 2, y0, 12, 12);
    x.fillStyle = '#f1e4dc'; x.fillRect(x0 + 7, y0, 1, 12); x.fillRect(x0 + 2, y0 + 5, 12, 1);
    x.fillStyle = '#fbfdff'; x.fillRect(x0, y0 + 13, 16, 2);
    out.ventanas.push({ x: x0 + 2, y: y0, z: 1, s: hash2(col, row) });
  }
  if (edificio && row === topRow) for (const k of [3, 11]) out.bombillos.push({ x: x0 + k, y: y0 + 9, c: (col * 2 + (k > 8 ? 1 : 0)) % LIGHTS.length, z: 1 });
}

// Toldo a rayas con nieve encima.
function toldo(x, L, col, row) {
  const lf = L.tileAt(col - 1, row) === 2, rt = L.tileAt(col + 1, row) === 2;
  const x0 = col * TILE, y0 = row * TILE;
  for (let px = 0; px < TILE; px++) {
    const raya = Math.floor(px / 4) % 2;
    x.fillStyle = '#fbfdff'; x.fillRect(x0 + px, y0, 1, 3);
    x.fillStyle = '#c6d3ef'; x.fillRect(x0 + px, y0 + 3, 1, 1);
    x.fillStyle = raya ? '#f3e4e6' : '#d9364c'; x.fillRect(x0 + px, y0 + 4, 1, px % 4 === 0 || px % 4 === 3 ? 4 : 5);
  }
  x.fillStyle = '#5a3a52';
  if (!lf) { x.fillRect(x0 + 1, y0 + 9, 2, 1); x.fillRect(x0, y0 + 4, 1, 4); }
  if (!rt) { x.fillRect(x0 + 13, y0 + 9, 2, 1); x.fillRect(x0 + 15, y0 + 4, 1, 4); }
}
