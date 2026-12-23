// Las fotos de las cartas (niveles 4 y 5), en pixel art de 112 x 72.
// Se arman con los mismos muñequitos del juego. Solo dibujo.
import { makeCanvas } from '../sprites.js';
import { hash2 } from '../level.js';
import { LIGHTS, sky } from './comun.js';

export const FOTO_W = 112, FOTO_H = 72;

// Mini-fuente de 3 x 5 para los letreros.
const LETRAS = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', H: '101101111101101', L: '100100100100111', M: '101111111101101', N: '110101101101101',
  O: '010101101101010', S: '011100010001110', T: '111010010010010', U: '101101101101111',
  '&': '010101010101011', '2': '110001010100111', '4': '101101111001001', '%': '101001010100101', '!': '010010010000010',
};

class Pincel {
  constructor(S, colores) {
    this.c = makeCanvas(FOTO_W, FOTO_H);
    this.x = this.c.getContext('2d');
    this.S = S;
    this.k = colores;
  }
  r(color, x, y, w = 1, h = 1) { this.x.fillStyle = color; this.x.fillRect(x, y, w, h); }
  disco(color, cx, cy, rad) {
    for (let dy = -rad; dy <= rad; dy++) {
      const m = Math.floor(Math.sqrt(rad * rad - dy * dy));
      this.r(color, cx - m, cy + dy, m * 2 + 1, 1);
    }
  }
  letrero(txt, x, y, color, s = 1) {
    [...txt].forEach((ch, i) => {
      const m = LETRAS[ch];
      if (m) for (let p = 0; p < 15; p++) if (m[p] === '1') this.r(color, x + (i * 4 + (p % 3)) * s, y + Math.floor(p / 3) * s, s, s);
    });
  }
  pon(sp, x, y) { this.x.drawImage(sp.c || sp, x, y); }
  corazon(x, y, i = 0, chico = true) { this.pon((chico ? this.S.heartsSmall : this.S.hearts)[i % 3], x, y); }
  brillo(x, y, color = '#fff3a6') { this.r(color, x - 1, y, 3, 1); this.r(color, x, y - 1, 1, 3); }
  luces(x0, x1, y, comba = 4, paso = 6) {
    for (let x = x0; x <= x1; x++) {
      const yy = y + Math.round(Math.sin(((x - x0) / (x1 - x0)) * Math.PI) * comba);
      this.r('#3b2244', x, yy);
      if ((x - x0) % paso === 3) this.r(LIGHTS[Math.floor((x - x0) / paso) % LIGHTS.length], x, yy + 1, 2, 2);
    }
  }
  sala(pared, franja, piso, y) {
    this.r(pared, 0, 0, FOTO_W, y);
    for (let x = 0; x < FOTO_W; x += 8) this.r(franja, x, 0, 3, y);
    this.r('#fff1dc', 0, y - 3, FOTO_W, 3);
    this.r(piso, 0, y, FOTO_W, FOTO_H - y);
    for (let i = 0; i < 5; i++) this.r('rgba(60,25,30,0.22)', 0, y + 4 + i * 5, FOTO_W, 1);
  }
  // Árbol de Navidad: cx = centro, y = piso.
  arbol(cx, y, h) {
    this.r('#6e4535', cx - 2, y - 5, 4, 5);
    const n = h - 5;
    for (let i = 0; i < n; i++) {
      const m = 1 + Math.floor((i / n) * h * 0.32 + (i % 8) * 0.45);
      this.r(i % 8 > 5 ? '#23694a' : '#2f8a5c', cx - m, y - h + i, m * 2, 1);
    }
    for (let i = 0; i < h * 0.6; i++) {
      const k = 0.15 + hash2(i, 3) * 0.8;
      const m = k * h * 0.3;
      this.r(LIGHTS[i % 5], Math.round(cx + (hash2(i, 8) * 2 - 1) * m), Math.round(y - h + k * n), 1 + (i % 3 === 0), 1 + (i % 3 === 0));
    }
    this.r('#ffd60a', cx - 2, y - h - 2, 4, 2); this.r('#ffd60a', cx - 1, y - h - 4, 2, 6);
  }
  regalo(x, y, w, h, color, cinta) {
    this.r('#3b2244', x - 1, y - h - 1, w + 2, h + 1);
    this.r(color, x, y - h, w, h);
    this.r(cinta, x + (w >> 1) - 1, y - h, 2, h); this.r(cinta, x, y - h + 2, w, 1);
    this.r(cinta, x + (w >> 1) - 3, y - h - 2, 2, 2); this.r(cinta, x + (w >> 1) + 1, y - h - 2, 2, 2);
  }

  // Ella y él. (x, y) = esquina izquierda y piso.
  ella(x, y, { cara = 3, torso = 'idle', flip = false, vestido = null, timida = false } = {}) {
    const H = this.S.her, k = flip ? 'f' : 'c';
    if (vestido) {
      const piel = this.k.her.skin;
      this.r(piel, x + 5, y - 5, 2, 4); this.r(piel, x + 9, y - 5, 2, 4);
      this.r('#2a1a2e', x + 4, y - 1, 3, 1); this.r('#2a1a2e', x + 9, y - 1, 3, 1);
    } else this.x.drawImage(H.legs.stand[k], x, y - 5);
    this.x.drawImage(H.torso[torso][k], x, y - 12);
    if (vestido) {
      const r = (c, a, b, w, h) => this.r(c, x + a, y + b, w, h);
      r(vestido, 6, -12, 4, 1); r(vestido, 5, -11, 6, 4);
      r('#ffd98a', 5, -8, 6, 1); // cinturón
      r(vestido, 5, -7, 6, 1); r(vestido, 4, -6, 8, 2); r(vestido, 3, -4, 10, 2);
      r('rgba(255,255,255,0.35)', 6, -11, 1, 3); r('rgba(255,255,255,0.35)', 5, -5, 1, 3); r('rgba(40,0,30,0.22)', 10, -7, 1, 5); r('rgba(40,0,30,0.22)', 7, -5, 1, 3);
    }
    this.x.drawImage(H.head[k], x, y - 24);
    this.x.drawImage(H.faces[cara][k], x + (flip ? 3 : 5), y - 18);
    if (timida) { this.r('#ff7f96', x + 4, y - 14, 2, 1); this.r('#ff7f96', x + 10, y - 14, 2, 1); }
  }
  el(x, y, { cara = 'happy', torso = 'hold', flip = false } = {}) {
    const H = this.S.him, k = flip ? 'f' : 'c';
    this.x.drawImage(H.legs.stand[k], x, y - 6);
    this.x.drawImage(H.torso[torso][k], x, y - 18);
    this.x.drawImage(H.head[k], x, y - 26);
    this.x.drawImage(H.faces[cara][k], x + 4, y - 21);
  }
  // Familiares: muñequitos sencillos, sin parecerse a nadie en particular.
  familiar(x, y, { pelo = '#2a1c1a', piel = '#c58a58', ropa = '#4d96ff', largo = false, alto = 22, gorro = false } = {}) {
    const t = y - alto;
    this.r('#3a3f5c', x + 2, y - 6, 3, 6); this.r('#3a3f5c', x + 6, y - 6, 3, 6);
    this.r(ropa, x + 1, t + 9, 9, alto - 14); this.r(piel, x, t + 11, 1, 5); this.r(piel, x + 10, t + 11, 1, 5);
    this.r(pelo, x + 1, t, 9, 5); this.r(pelo, x + 2, t - 1, 7, 1);
    if (largo) { this.r(pelo, x, t + 2, 2, 11); this.r(pelo, x + 9, t + 2, 2, 11); }
    this.r(piel, x + 2, t + 3, 7, 6); this.r(piel, x + 4, t + 9, 3, 1);
    this.r('#2a1a1a', x + 3, t + 5); this.r('#2a1a1a', x + 7, t + 5);
    this.r('#8c2f3a', x + 3, t + 6); this.r('#8c2f3a', x + 7, t + 6); this.r('#8c2f3a', x + 4, t + 7, 3, 1);
    if (gorro) { this.r('#e8364f', x + 2, t - 3, 6, 3); this.r('#ffffff', x + 1, t, 9, 1); this.r('#ffffff', x + 8, t - 3, 2, 2); }
  }
}

const ESCENAS = {
  // Las dos bolsas: Navidad y cumpleaños. Ella, un ángel caído del cielo.
  bolsas(p) {
    p.sala('#f3c9a8', '#efbd98', '#a8694c', 54);
    p.luces(0, 111, 3, 5);
    p.arbol(98, 58, 42);
    // alitas y aureola
    for (let i = 0; i < 10; i++) for (const x of [15 - i, 24 + i]) {
      const y = 53 - Math.round(i * 0.9), h = 11 - i + (i % 3 === 2 ? 2 : 0);
      p.r('#ffffff', x, y, 1, h); p.r('#b9c6ea', x, y + h, 1, 1); p.r('#b9c6ea', x, y - 1, 1, 1);
    }
    p.ella(12, 64, { cara: 4, torso: 'fall' });
    p.r('#ffd60a', 16, 36, 8, 1); p.r('#ffd60a', 15, 37); p.r('#ffd60a', 24, 37); p.r('#fff3a6', 16, 38, 8, 1);
    p.el(74, 64, { cara: 'love', torso: 'cheer', flip: true });
    const bolsa = (x, color, oscuro) => {
      p.r('#3b2244', x - 1, 47, 18, 20); p.r(color, x, 48, 16, 18); p.r(oscuro, x + 13, 48, 3, 18);
      p.r('#fff7ea', x + 4, 43, 1, 5); p.r('#fff7ea', x + 11, 43, 1, 5); p.r('#fff7ea', x + 4, 42, 8, 1);
    };
    // Lo que asoma: un carro, una gomita y el buso.
    p.r(p.k.fotos.buso, 53, 39, 12, 9); p.r('rgba(0,0,0,0.2)', 57, 39, 4, 2); p.r(p.k.fotos.buso, 50, 42, 4, 6); p.r(p.k.fotos.buso, 64, 42, 3, 6);
    p.pon(p.S.gomitas[3], 40, 36);
    bolsa(33, '#d9364c', '#a82238'); bolsa(52, '#8d6ade', '#6a4bb8');
    p.arbol(40, 63, 11);
    p.r('#ffe3ef', 56, 57, 8, 5); p.r('#ff8fb8', 56, 57, 8, 1); p.r('#ffffff', 59, 53, 1, 4); p.r('#ffb02e', 59, 51, 1, 2); // ponqué
    const carro = (x, y, c) => { p.r(c, x, y, 13, 4); p.r(c, x + 3, y - 3, 7, 3); p.r('#cfe9ff', x + 4, y - 2, 2, 2); p.r('#cfe9ff', x + 7, y - 2, 2, 2); for (const d of [2, 9]) { p.r('#2a1a2e', x + d, y + 3, 3, 3); p.r('#d5d8e2', x + d + 1, y + 4); } };
    carro(27, 65, '#4d96ff'); carro(60, 65, '#ff9f1c');
    p.corazon(66, 28, 0); p.corazon(91, 33, 1); p.corazon(30, 32, 2); p.brillo(48, 32); p.brillo(70, 22);
  },

  // H&M: ella saliendo del probador con el vestido.
  vestido(p) {
    p.r('#f4eef0', 0, 0, 112, 56); p.r('#d9c9c4', 0, 56, 112, 16); p.r('#c9b5af', 0, 56, 112, 1);
    for (let x = 6; x < 112; x += 14) p.r('#cbb9b4', x, 57, 1, 15);
    p.r('#ffffff', 4, 3, 38, 15); p.r('#e50010', 5, 4, 36, 13);
    p.letrero('H&M', 12, 6, '#ffffff', 2);
    // perchero
    p.r('#6a6680', 3, 27, 30, 1); p.r('#6a6680', 4, 27, 1, 30); p.r('#6a6680', 31, 27, 1, 30);
    ['#4d96ff', '#ffd75e', '#52d273', '#c39bff', '#ff9f1c'].forEach((c, i) => { p.r('#6a6680', 9 + i * 5, 28, 1, 2); p.r(c, 7 + i * 5, 30, 4, 13 + (i % 2) * 3); });
    // probador con la cortina abierta
    p.r('#7a4b5a', 58, 12, 50, 50); p.r('#fff3dc', 62, 16, 42, 46); p.r('#ffe6bd', 62, 16, 42, 10);
    p.r('#6a6680', 58, 14, 50, 2);
    for (let i = 0; i < 5; i++) { p.r(i % 2 ? '#b8324a' : '#d8445e', 58 + i * 2, 16, 2, 46); p.r(i % 2 ? '#b8324a' : '#d8445e', 98 + i * 2, 16, 2, 46); }
    p.disco('#fff9ec', 83, 44, 15);
    p.ella(75, 66, { cara: 3, torso: 'fall', vestido: p.k.fotos.vestido, timida: true });
    p.el(38, 68, { cara: 'love', torso: 'hold' });
    p.corazon(52, 36, 0, false); p.corazon(46, 30, 1); p.corazon(60, 28, 2);
    for (const [x, y] of [[71, 36], [95, 40], [70, 56], [96, 58], [83, 24]]) p.brillo(x, y, '#ffc83d');
  },

  // Falabella: ella, muy disimulada, frente al reloj en descuento.
  reloj(p) {
    p.r('#eef2ea', 0, 0, 112, 58); p.r('#c7cdbf', 0, 58, 112, 14);
    for (let x = 0; x < 112; x += 16) p.r('#b4bbab', x, 59, 1, 13);
    p.r('#8dc21f', 0, 0, 112, 12); p.r('#6f9c14', 0, 12, 112, 1);
    p.letrero('FALABELLA', 21, 1, '#ffffff', 2);
    // vitrina
    p.r('#5a5f6e', 40, 18, 32, 42); p.r('#dff1ff', 42, 20, 28, 26); p.r('#8a5a48', 42, 46, 28, 14); p.r('#a87458', 42, 46, 28, 2);
    p.r('#ffffff', 44, 22, 1, 18); p.r('#ffffff', 46, 22, 1, 9);
    // el reloj sencillo
    p.r('#3a3743', 53, 22, 6, 23); p.r('#55515f', 54, 22, 1, 23);
    p.disco(p.k.him.watch, 56, 33, 7); p.disco('#fdfdf8', 56, 33, 5);
    p.r('#2a1a2e', 56, 29, 1, 5); p.r('#2a1a2e', 56, 33, 4, 1); p.r(p.k.him.watch, 64, 32, 1, 3);
    p.r('#d9364c', 37, 49, 38, 9); p.letrero('DESCUENTO', 38, 51, '#ffffff');
    p.ella(20, 69, { cara: 2, torso: 'swing' });
    p.el(77, 69, { cara: 'happy', torso: 'waveA' });
    // «está en descuento», sin querer queriendo
    p.r('#3b2244', 5, 21, 25, 15); p.r('#ffffff', 6, 22, 23, 13); p.r('#ffffff', 21, 35, 4, 3); p.r('#ffffff', 23, 38, 2, 2);
    p.r('#d9364c', 8, 24, 13, 9);
    p.r('#ffffff', 10, 25, 2, 2); p.r('#ffffff', 17, 30, 2, 2); for (let i = 0; i < 7; i++) p.r('#ffffff', 17 - i, 25 + i);
    p.r('#3b2244', 23, 26, 1, 4); p.r('#3b2244', 23, 32); p.r('#3b2244', 26, 26, 1, 4); p.r('#3b2244', 26, 32);
    p.corazon(96, 32, 0); p.corazon(101, 26, 1); p.letrero('!', 90, 30, '#d9364c', 2);
  },

  // La entrega de regalos con la familia; ella, tímida.
  regalos(p) {
    p.sala('#7c3f57', '#873f5b', '#8a5a48', 50);
    p.luces(0, 56, 2, 5); p.luces(56, 111, 2, 5);
    p.arbol(97, 56, 46);
    // sofá con la familia mirando
    p.familiar(6, 53, { ropa: '#52a873', largo: true, pelo: '#4b3528' });
    p.familiar(20, 53, { ropa: '#e0a83c', alto: 25, piel: '#b5713f' });
    p.familiar(68, 53, { ropa: '#c65c86', largo: true, pelo: '#2a1c1a', alto: 23 });
    p.familiar(80, 53, { ropa: '#4d7fc4', alto: 24, piel: '#a9683a', gorro: true });
    p.r('#3f5f8f', 0, 48, 34, 10); p.r('#4f73a8', 0, 46, 34, 3); p.r('#33507c', 0, 57, 34, 2);
    p.r('#e9d3b4', 27, 60, 50, 9); p.r('#e9d3b4', 30, 59, 44, 11); p.r('#cfa97f', 30, 68, 44, 1); // tapete
    p.ella(32, 67, { cara: 2, vestido: p.k.fotos.vestido, timida: true });
    p.el(57, 67, { cara: 'love', torso: 'hold', flip: true });
    p.regalo(47, 58, 9, 7, '#ffffff', '#e8364f');
    p.regalo(84, 66, 11, 9, '#4d96ff', '#ffd60a'); p.regalo(97, 68, 12, 8, '#52d273', '#ffffff'); p.regalo(8, 69, 13, 8, '#ff9f1c', '#8d2f4a'); 
    p.corazon(50, 36, 0, false); p.corazon(43, 32, 1); p.corazon(59, 31, 2);
  },

  // Este 24: juntos otra vez, con las dos familias.
  este24(p) {
    p.sala('#3d4a86', '#43518f', '#7a4b3a', 50);
    // ventanal con fuegos artificiales
    p.r('#fff1dc', 25, 5, 62, 33); p.r('#141a45', 27, 7, 58, 29);
    for (let i = 0; i < 18; i++) p.r('#cdd8f5', 28 + Math.floor(hash2(i, 5) * 56), 8 + Math.floor(hash2(i, 6) * 26));
    [[36, 16, '#ff4d6d'], [76, 15, '#52d273'], [56, 12, '#4d96ff']].forEach(([cx, cy, c]) => {
      for (let a = 0; a < 10; a++) for (const d of [3, 5, 7]) p.r(d === 7 ? '#ffffff' : c, Math.round(cx + Math.cos(a * 0.628) * d), Math.round(cy + Math.sin(a * 0.628) * d * 0.8));
    });
    p.luces(0, 111, 1, 3);
    p.familiar(1, 58, { ropa: '#52a873', largo: true, pelo: '#4b3528' });
    p.familiar(14, 57, { ropa: '#e0a83c', alto: 25, piel: '#b5713f', gorro: true });
    p.familiar(27, 58, { ropa: '#c65c86', largo: true, alto: 21 });
    p.familiar(74, 58, { ropa: '#8d6ade', largo: true, pelo: '#3a2018', piel: '#dba06c', alto: 22 });
    p.familiar(87, 57, { ropa: '#4d7fc4', alto: 25, piel: '#c98d5c' });
    p.familiar(100, 58, { ropa: '#d9694c', alto: 21, largo: true, pelo: '#1f1410', piel: '#dba06c', gorro: true });
    p.r('#e9d3b4', 37, 61, 40, 9); p.r('#e9d3b4', 40, 60, 34, 11); p.r('#cfa97f', 40, 69, 34, 1); // tapete
    p.ella(43, 68, { cara: 5, vestido: p.k.fotos.vestido });
    p.el(54, 68, { cara: 'love', torso: 'hold', flip: true });
    p.pon(p.S.arya.sit, 22, 58);
    // globos dorados: 24
    p.letrero('24', 50, 20, '#a87000', 2); p.letrero('24', 49, 19, '#ffd23f', 2);
    p.corazon(46, 36, 1); p.corazon(63, 34, 2); p.brillo(40, 42); p.brillo(74, 42);
    p.regalo(80, 69, 11, 8, '#e8364f', '#ffffff'); p.regalo(93, 70, 10, 7, '#52d273', '#ffd60a');
  },

  // Nivel 4: los dos en el trineo, con la luna detrás.
  trineo(p) {
    sky({ ctx: p.x, w: FOTO_W, h: FOTO_H });
    for (let i = 0; i < 34; i++) p.r('#ffffff', Math.floor(hash2(i, 41) * 112), Math.floor(hash2(i, 42) * 56));
    p.disco('#6f79a8', 50, 30, 27); p.disco('#fff5d6', 50, 30, 23);
    p.disco('#f0e2b6', 40, 22, 4); p.disco('#f0e2b6', 60, 18, 2); p.disco('#f0e2b6', 58, 40, 3);
    for (let i = 0; i < 7; i++) {
      const x = i * 17 - 3, y = 60 + (i % 3) * 2;
      p.r('#2a2350', x, y + 4, 14, 12); p.r('#ffffff', x - 1, y + 2, 16, 3); p.r('#ffd98a', x + 3, y + 7, 3, 3); p.r('#ffd98a', x + 9, y + 7, 3, 3);
    }
    p.ella(38, 53, { cara: 4 }); p.el(52, 54, { cara: 'happy', torso: 'waveB', flip: true });
    p.r('#3b2244', 31, 43, 40, 12); p.r('#d9364c', 32, 44, 38, 10); p.r('#a82238', 32, 51, 38, 3); p.r('#ffd23f', 32, 46, 38, 1);
    p.r('#d9364c', 29, 38, 5, 14); p.r('#ffd23f', 28, 37, 7, 2); p.r('#d9364c', 69, 41, 4, 9); p.r('#ffd23f', 68, 40, 7, 2);
    p.r('#8a5a48', 37, 54, 2, 3); p.r('#8a5a48', 63, 54, 2, 3); p.r('#ffd23f', 30, 57, 44, 2); p.r('#ffd23f', 74, 55, 2, 3);
    for (let x = 74; x < 88; x++) p.r('#a8744a', x, 47 + Math.round(Math.sin((x - 74) / 5) * 1.5));
    p.pon(p.S.arya.run1, 87, 38); p.r('#ff3b3b', 104, 41, 2, 2);
    for (const [a, b] of [[97, 34], [101, 34]]) { p.r('#a8744a', a, b, 1, 4); p.r('#a8744a', a - 1, b + 1, 3, 1); }
    for (let i = 0; i < 6; i++) p.brillo(25 - i * 4, 52 + (i % 3) * 3 - i, i % 2 ? '#ffffff' : '#ffd60a');
    p.corazon(48, 22, 0, false);
  },
};

const hechas = {};
// Devuelve el canvas de la foto (se dibuja una sola vez).
export function foto(nombre, S, config) {
  if (!ESCENAS[nombre]) return null;
  if (!hechas[nombre]) {
    const p = new Pincel(S, { her: config.her, him: config.him, fotos: config.texts.nochebuena.fotos });
    ESCENAS[nombre](p);
    hechas[nombre] = p.c;
  }
  return hechas[nombre];
}