// El final del nivel 5: la cajita del regalo y el corazón de oro que sale del juego.
// Va por fases (g.ending.regalo.fase):
//   cierra  → él le pide cerrar los ojos; a oscuras le entregas la cajita de verdad y tocas el botón
//   abre    → vuelve la imagen: él tiene una cajita igual
//   muestra → le pide abrir la suya primero; el juego espera el segundo botón
//   regala  → se abre la del juego, sale el corazón y se va por debajo de la pantalla, hacia ella
const suave = (k) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

const GUION = { // cuándo dice cada frase y cuánto dura el globo (segundos)
  cierra: [[0.8, 3.6], [4.6, 3.2], [8, 3.8]],
  muestra: [[0.8, 3.8], [5, 3.8], [9.2, 600]],
  regala: [[2.6, 3], [6, 3.4], [9.8, 4]],
};
const ESPERA = { cierra: 14, muestra: 10.5 };
const CAE = 11, FIN = 14.4;

export const nuevoRegalo = () => ({ fase: 'cierra', t: 0, n: 0, ojos: 0, late: 0 }); // ojos: 0 abiertos, 1 cerrados
const fase = (r, f) => Object.assign(r, { fase: f, t: 0, n: 0 });
export const esperando = (r) => r.t > ESPERA[r.fase] && (r.fase !== 'cierra' || r.ojos >= 1);
export const boton = (r, T) => (r.fase === 'cierra' ? T.boton : T.boton2);

export function tocar(g, r) {
  g.bubbles = {};
  if (r.fase === 'cierra') fase(r, 'abre');
  else { fase(r, 'regala'); g.emit('cajita'); }
}
// → true cuando terminó todo.
export function pasoRegalo(g, r, T, dt) {
  r.t += dt;
  const guion = GUION[r.fase], dice = { cierra: T.dice, muestra: T.cajita, regala: T.corazon }[r.fase];
  if (guion && r.n < dice.length && r.t >= guion[r.n][0]) { g.say('him', dice[r.n], guion[r.n][1]); r.n++; }

  if (r.fase === 'cierra' && r.t > 9.6 && r.ojos < 1) {
    r.ojos = Math.min(1, r.ojos + dt / 2.4);
    if (r.ojos === 1) g.emit('musica', { cual: null }); // a oscuras solo queda el latido
  }
  if (r.fase === 'abre') {
    r.ojos = Math.max(0, r.ojos - dt / 1.4);
    if (r.ojos === 0) fase(r, 'muestra');
  }
  if (r.fase === 'regala') {
    if (r.t >= 0.9 && !r.sale) { r.sale = true; g.emit('corazonOro'); g.emit('musica', { cual: T.musica }); }
    return r.t >= FIN;
  }
  if (r.ojos >= 1 || r.fase === 'muestra') {
    r.late += dt;
    if (r.late >= 1.15) { r.late = 0; g.emit('latido'); }
  }
  return false;
}

// ---------- Dibujo ----------
const COLOR = { o: '#7a4a0c', d: '#d18a1e', g: '#ffc531', h: '#fff6c9' };
const CORAZON = [
  '.ooo...ooo.',
  'ohhgooogggo',
  'ohggggggggo',
  'ohggggggggo',
  'ogggggggggo',
  '.ogggggggo.',
  '..ogggggo..',
  '...odgdo...',
  '....odo....',
  '.....o.....',
];
function corazon(ctx, x, y, e, cadena) {
  const r = (c, X, Y, w = 1, h = 1) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + (X - 5.5) * e), Math.round(y + (Y - 5) * e), Math.ceil(w * e), Math.ceil(h * e)); };
  if (cadena) { // la argolla y la cadenita, en V
    for (let i = 0; i < 9; i++) for (const l of [-1, 1]) r(i % 2 ? COLOR.d : COLOR.g, 5 + l * (1 + i), -2 - i);
    r(COLOR.g, 4, -2, 3, 1); r(COLOR.g, 4, -1); r(COLOR.g, 6, -1); r(COLOR.d, 4, 0, 3, 1);
  }
  CORAZON.forEach((fila, Y) => [...fila].forEach((c, X) => { if (COLOR[c]) r(COLOR[c], X, Y); }));
}
// Lo que dice la tapa, como en la caja de verdad.
const MARCA = [
  '#.#.###.#.#.#.#..#.#.###',
  '#.#.#...#.#.#.##.#.#.#..',
  '##..##..#.#.#.#.##...###',
  '#.#.#...#.#.#.#..#.....#',
  '#.#.###..#..#.#..#...###',
];
const pulso = (r) => (r.late < 0.12 || (r.late > 0.26 && r.late < 0.38) ? 1 : 0); // tun-tun, a la par del sonido

// Antes de los párpados: la cajita en las manos de él, y el corazón cuando sale.
export function dibujaCajita(R, r, t) {
  if (r.fase === 'cierra') return;
  const { ctx, w, h } = R, e = Math.max(1, Math.round(h / 90)), cx = Math.round(w / 2);
  const regala = r.fase === 'regala',
    // Al abrirse baja un poco, para que el corazón quepa entre la cajita y el globo.
    y0 = Math.round(h * (0.67 + (regala ? 0.14 * suave(r.t / 0.9) : 0))), abre = regala ? suave(r.t / 0.9) : 0, cae = regala ? suave((r.t - CAE) / 2.4) : 0;
  const salta = regala ? 0 : pulso(r), by = y0 + Math.round(cae * h * 0.6) - salta;
  const b = (c, X, Y, W, H) => { ctx.fillStyle = c; ctx.fillRect(cx + X * e, by + Y * e, W * e, H * e); };

  if (abre > 0) { // la tapa negra queda atrás, levantada, y se ve el forro
    const H = Math.max(1, Math.round(12 * abre));
    b('#08070a', -14, 5 - H, 28, H); b('#2b292f', -13, 6 - H, 26, Math.max(0, H - 1));
    b('#08070a', -13, 3, 26, 4); b('#f4ead6', -12, 4, 24, 3); b('#d9c8a5', -12, 6, 24, 1);
  }
  b('#4d3514', -13, 6, 26, 8); b('#b98f4e', -12, 7, 24, 6); b('#d3ab69', -12, 7, 24, 1); b('#96703a', -12, 12, 24, 1);
  if (!abre) {
    b('#08070a', -14, -7, 28, 14); b('#1e1c21', -13, -3, 26, 9); b('#3b3840', -13, -6, 26, 3);
    MARCA.forEach((fila, Y) => [...fila].forEach((c, X) => { if (c === '#') b(Y < 2 ? '#ffe08a' : '#e0ab45', X - 12, Y - 1, 1, 1); }));
    if (salta) b('#fff6c9', -13, 6, 26, 1); // la luz que se escapa con cada latido
  }

  if (!regala || r.t < 0.6) return;
  const sube = suave((r.t - 0.6) / 1.8);
  // Sale de la cajita, flota, y al final crece y se va por debajo de la pantalla.
  const E = e * (0.5 + 0.5 * sube + 4 * cae), flota = Math.sin(t * 2.4) * e * 0.6 * sube * (1 - cae);
  const y = y0 - sube * h * 0.15 + flota + cae * (h * 0.75 + 7 * E);
  if (cae < 0.5) for (let i = 0; i < 10; i++) { // destellos
    const a = i * 0.628 + t * 0.5, d = (13 + 3 * Math.sin(t * 3 + i * 2)) * e * sube;
    if (Math.sin(t * 6 + i * 1.7) > -0.2) { ctx.fillStyle = i % 2 ? '#fff6c9' : '#ffc531'; ctx.fillRect(Math.round(cx + Math.cos(a) * d * 1.3), Math.round(y + Math.sin(a) * d), e, e); }
  }
  corazon(ctx, cx, y, E, true);
}
// Encima de lo negro: un corazoncito que apenas se ve, para quien tiene los ojos abiertos.
export function dibujaLatido(R, r) {
  if (r.ojos < 1) return;
  const { ctx, w, h } = R;
  ctx.globalAlpha = 0.16 + 0.3 * pulso(r);
  corazon(ctx, w / 2, h * 0.42, Math.max(1, Math.round(h / 110)), false);
  ctx.globalAlpha = 1;
}
