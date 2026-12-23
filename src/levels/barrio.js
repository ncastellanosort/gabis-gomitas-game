// Nivel 5 · La Nochebuena de Gabis, en primera persona. El barrio visto desde arriba:
// cada letra es una casilla. La física de plataformas no se usa aquí.
import { createBase } from '../level.js';

// a b e = casas con interior · c d f g h k = casas macizas · D puerta · X puerta del garaje
// _ piso de madera · = cocina · . adoquín · (espacio) nieve · ~ hielo · + cerca
// S inicio · 1 2 3 cajas · B buñuelos · R Cariñosito · E estrella · A árbol · L farol
// T pino · C Chif · O Tiana · N pesebre · P Pipu · V bufanda · M muñeco de nieve · * velita
export const MAPA = [
  'aaaaaaaaaaaaeeeeeeeeeeeeebbbbbbbbbbbb',
  'a____a_____aeeee_____eeeeb====b_____b',
  'a_1__a___2_aeeee__E__eeeeb=B==b__*__b',
  'a____D_____aeeee_____eeeeb====D_____b',
  'a_*__a_____aeeee_____eeeeb=R==b__*__b',
  'a_3__a__S__aeeeeeeXeeeeeeb====b_____b',
  'a____a_____a T L  .  * T b====b_____b',
  'aaaaaaaaDaaa      .      bbbbbbbbDbbb',
  'c*...L..............L..........L....d',
  'c.................................*.d',
  'c..*.....L.................L........d',
  'cffffffff...................ggggggggd',
  'cffffffff.*...............*.ggggggggd',
  'cffffffff....L.........L....ggggggggd',
  'chhh.*......................ggggggggd',
  'chhh..............A.........ggggggggd',
  'chhhhhhhh...................gggM   *d',
  'chhhhhhhh....L.........L....ggg  T  d',
  'chhhhhhhh..*.............*..ggg     d',
  'chhhhhhhh...................ggg  .  d',
  'c...................................d',
  'c..L.....*...L......*...L......L....d',
  'c++++++   +++++++k+++++++   ++++++++d',
  'cT      .      T kT              T  d',
  'c       .   M    k  ~~~~~~~~~~~~~~  d',
  'c   C   .        k ~~~~~~~~~~~~~~~  d',
  'c       .  *     k*~~~~~~~P~~~~~~~  d',
  'cT      N  O     k ~~~~~~~~~~~~~~~  d',
  'c  *          T  kM ~~~~~~~~~~~~ TTVd',
  'cccccccccccccccckkddddddddddddddddddd',
];
const PISO = { S: '_', 1: '_', 2: '_', 3: '_', E: '_', B: '=', R: '=', A: '.', L: '.', T: ' ', C: ' ', O: ' ', N: ' ', P: '~', V: ' ', M: ' ' };
export const MACIZAS = 'abecdfghk+';
export const ADENTRO = '_=';

// Cuadros con las cartas: casilla de pared, cara (n s e o = hacia dónde mira) y su orden.
export const CUADROS = [
  { c: 8, f: 0, cara: 's' }, // su cuarto: lo primero que ve
  { c: 6, f: 11, cara: 'n' }, // la calle de su casa
  { c: 31, f: 11, cara: 'n' }, // la calle de la cocina
  { c: 17, f: 25, cara: 'e' }, // el parque helado
];
export const ESPEJO = { c: 11, f: 4, cara: 'o' };
const PASO = { n: [0, -1], s: [0, 1], e: [1, 0], o: [-1, 0] };

export function createBarrioLevel() {
  const B = createBase('barrio', 'xmas', 60);
  B.ground(0, 59);
  const L = B.finish(Array.from({ length: 60 }, (_, c) => c));
  L.ancho = MAPA[0].length;
  L.alto = MAPA.length;
  L.cosas = {}; // letra → [{ x, y }] en casillas (centro)
  L.piso = MAPA.map((fila, f) => [...fila].map((ch, c) => {
    if (ch === '*' || ch === 'X' || PISO[ch]) (L.cosas[ch] ||= []).push({ x: c + 0.5, y: f + 0.5 });
    if (ch === '*') return MACIZAS.includes(fila[c - 1]) || PISO[fila[c - 1]] ? ' ' : fila[c - 1];
    return PISO[ch] || ch;
  }));
  L.en = (x, y) => L.piso[Math.floor(y)]?.[Math.floor(x)] ?? 'c';
  L.uno = (ch) => L.cosas[ch][0];
  L.cuadros = CUADROS.map((q) => ({ ...q, ...frente(q) }));
  L.espejo = { ...ESPEJO, ...frente(ESPEJO) };
  L.inicio = { ...L.uno('S'), a: -Math.PI / 2 };
  L.hearts = L.cosas['*'].map(() => ({ x: -9999, y: 0 })); // las velitas las recoge barrio-logica.js
  L.gomitas = ['bolas', 'bunuelos', 'natilla', 'nino', 'estrella'].map((kind, i) => ({ kind, x: -9999, y: 0, color: i }));
  // El cable misterioso: del árbol al garaje.
  L.cable = [[18.5, 15], [17.2, 13], [19, 11], [17.6, 9.3], [18.9, 7.6], [18.4, 6], [18.6, 4], [18.5, 2.6]];
  return L;
}
// Punto donde uno se para a ver una pared, y hacia dónde mira.
function frente({ c, f, cara }) {
  const [dx, dy] = PASO[cara];
  return { x: c + 0.5 + dx * 0.5, y: f + 0.5 + dy * 0.5, nx: dx, ny: dy };
}

// Zona del barrio (la prende su objeto): su casa, la cocina, el parque, el pesebre, la plaza.
export function zonaDe(x, y) {
  if (y >= 20) return x > 17 ? 2 : 3;
  if (y < 14 && x < 12) return 0;
  if (y < 20 && x >= 25) return 1;
  return y < 20 && x < 9 ? 3 : 4;
}
