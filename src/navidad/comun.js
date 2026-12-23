// Arte navideño compartido (menú, niveles 4 y 5). Solo dibujo.
import { hash2 } from '../level.js';
import { fromRows } from '../sprites.js';

// Cielo de Nochebuena en franjas, de arriba abajo.
export const SKY_XMAS = ['#141a45', '#1a2254', '#222c64', '#2c3874', '#394683', '#4a5692', '#5f69a2', '#7a80b3', '#9a9bc6'];
export const LIGHTS = ['#ff4d6d', '#ffd60a', '#52d273', '#4d96ff', '#ff9f1c'];

const HAT = ['.......rr....', '.....rrrrr...', '....rRrrrrr..', '...rrRrrr.ww.', '..rrrRrrr.ww.', '.wwwwwwwwww..', '.wwwwwwwwww..'];
const ANTLERS = ['b.b...b.b', 'bbb...bbb', '..b...b..', '..bb.bb..'];
let S = null;
const sprites = () => (S ||= {
  hat: fromRows('gorrito', HAT, { r: '#e8364f', R: '#b3223a', w: '#ffffff' }),
  antlers: fromRows('cachos', ANTLERS, { b: '#a8744a' }),
});

// Gorritos y cachos: se ponen justo después de R.drawHer / drawHim / drawArya,
// que dejan en R.heads dónde quedó cada cabeza en este cuadro.
export function hatHer(R) { put(R, 'her', 'hat', 1, -4); }
export function hatHim(R) { put(R, 'him', 'hat', 1, -4); }
export function antlersArya(R) { put(R, 'arya', 'antlers', 8, -3); }
function put(R, who, sprite, dx, dy) {
  const h = R.heads[who];
  if (!h) return;
  const s = sprites()[sprite];
  R.ctx.drawImage(h.flip ? s.f : s.c, h.x + (h.flip ? h.w - dx - s.w : dx), h.y + dy);
}
// Gorrito suelto en coordenadas de pantalla (para los demás personajes).
export function hatAt(R, x, y, flip = false) {
  const s = sprites().hat;
  R.ctx.drawImage(flip ? s.f : s.c, Math.round(x), Math.round(y));
}

export function sky(R, colors = SKY_XMAS) {
  const { ctx, w, h } = R;
  const band = Math.ceil((h * 0.85) / colors.length);
  colors.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, i * band, w, i === colors.length - 1 ? h : band);
  });
}

// Nieve que cae en espacio de pantalla; wind en px/s (negativo = hacia la izquierda).
export function snow(R, t, { n = 70, wind = -8, speed = 1 } = {}) {
  const { ctx, w, h, cx, cy } = R;
  const W = w + 20, H = h + 10;
  for (let i = 0; i < n; i++) {
    const near = i % 4 === 0;
    const k = near ? 1 : 0.55;
    const x = (((hash2(i, 61) * W + t * wind * (k + 0.4) + Math.sin(t * 0.9 + i) * 5 - cx * k * 0.8) % W) + W) % W - 10;
    const y = (((hash2(i, 62) * H + t * speed * (near ? 34 : 20) * (0.8 + hash2(i, 63) * 0.5) - cy * k) % H) + H) % H - 5;
    ctx.fillStyle = near ? '#ffffff' : '#cdd8f5';
    const s = near ? 2 : 1;
    ctx.fillRect(Math.round(x), Math.round(y), s, s);
  }
}
