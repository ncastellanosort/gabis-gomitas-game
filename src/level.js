// Base común de los niveles: casillas, colisiones y decoración automática.
// Cada nivel (src/levels/*.js) usa estas funciones para construirse.

export const TILE = 16;
// THOUGHT: nube de pensamiento (nivel 3). Sostiene como una nube, pero el
// juego puede apagarla un rato (ver L.gate).
// DOOR: puerta de la casa (nivel 2). Es sólida mientras L.doorGate() diga que
// está cerrada (sin doorGate, siempre está cerrada).
export const T = { EMPTY: 0, SOLID: 1, WOOD: 2, CLOUD: 3, THOUGHT: 4, DOOR: 5 };
export const GROUND = 12; // fila donde está el suelo normal

// Ruido determinista: la decoración sale igual en cada partida.
export function hash2(x, y) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function createBase(id, theme, cols, rows = 15) {
  const tiles = new Uint8Array(cols * rows);
  const set = (c, r, t) => {
    if (c >= 0 && c < cols && r >= 0 && r < rows) tiles[r * cols + c] = t;
  };
  const tileAt = (c, r) => (c < 0 || c >= cols || r < 0 || r >= rows ? T.EMPTY : tiles[r * cols + c]);
  const surfaceRow = (c) => {
    for (let r = 0; r < rows; r++) if (tileAt(c, r) === T.SOLID) return r;
    return -1;
  };

  const thoughtIdx = new Int16Array(cols * rows).fill(-1);
  const L = {
    id,
    theme,
    cols,
    rows,
    width: cols * TILE,
    height: rows * TILE,
    tiles,
    tileAt,
    // Los bordes laterales del nivel son paredes; por abajo se cae al agua.
    isSolid: (c, r) => {
      if (c < 0 || c >= cols) return true;
      const t = tileAt(c, r);
      if (t === T.DOOR) return !L.doorGate || !!L.doorGate();
      return t === T.SOLID;
    },
    // Plataformas que solo sostienen desde arriba. Las nubes de pensamiento
    // preguntan a L.gate(índice) si están encendidas (sin gate, siempre lo están).
    isOneWay: (c, r) => {
      const t = tileAt(c, r);
      if (t === T.THOUGHT) return !L.gate || L.gate(thoughtIdx[r * cols + c]);
      return t === T.WOOD || t === T.CLOUD;
    },
    thoughts: [],
    gate: null,
    // Nivel 2 (caso de Pipu). Vacíos en los demás niveles.
    doorGate: null, // () => true mientras la puerta esté cerrada
    door: null, // { col, r0, r1, x, y }
    stations: [], // [{ id, type, x, y, surface? }]
    interiors: [], // [{ x0, x1 }] px: dentro de la casa
    rooms: [], // [{ name, x0, x1 }] px
    rain: null, // { x0, x1 } px
    uvMarks: [], // [{ x, y, type }]
    acts: [], // [{ x, act }]
    furniture: [], // [{ type, x, y }] solo visual
    waterY: 13 * TILE + 4,
    start: { x: 0, y: 0 },
    gomitas: [],
    hearts: [],
    springs: [],
    npcSpots: [],
    decor: [],
    shades: [],
    pits: [],
    garland: null,
  };

  const B = {
    level: L,
    px: (c) => c * TILE + TILE / 2,
    ground(c0, c1, top = GROUND) {
      for (let c = c0; c <= c1; c++) for (let r = top; r < rows; r++) set(c, r, T.SOLID);
    },
    block(c0, c1, r0, r1) {
      for (let c = c0; c <= c1; c++) for (let r = r0; r <= r1; r++) set(c, r, T.SOLID);
    },
    plat(c0, c1, r, t = T.WOOD) {
      for (let c = c0; c <= c1; c++) set(c, r, t);
    },
    // Nube de pensamiento: line es el índice de la frase que dice ella al pisarla.
    thought(c0, c1, r, line) {
      const i = L.thoughts.length;
      L.thoughts.push({ c0, c1, r, line, x: ((c0 + c1 + 1) * TILE) / 2, y: r * TILE });
      for (let c = c0; c <= c1; c++) {
        set(c, r, T.THOUGHT);
        thoughtIdx[r * cols + c] = i;
      }
    },
    // Corazoncitos: lista de [columna, fila]
    hearts(list) {
      L.hearts = list.map(([c, r]) => ({ x: c * TILE + 8, y: r * TILE + 8 }));
    },
    // Honguitos saltarines: lista de [columna, fila de la superficie]
    springs(list) {
      L.springs = list.map(([c, r]) => ({ x: B.px(c), base: r * TILE, top: r * TILE - 10 }));
    },
    // Decoración apoyada en la primera superficie sólida de la columna.
    put(type, c, extra = {}) {
      const r = surfaceRow(Math.floor(c));
      if (r > 0) L.decor.push({ type, x: c * TILE + 8, y: r * TILE, ...extra });
    },
    // Calcula huecos con agua y siembra flores y pasto donde no estorban.
    finish(busyCols = []) {
      for (let c = 0; c < cols; c++) {
        if (tileAt(c, rows - 1) === T.SOLID) continue;
        const last = L.pits[L.pits.length - 1];
        if (last && last[1] === c - 1) last[1] = c;
        else L.pits.push([c, c]);
      }
      const busy = new Set(busyCols.map(Math.floor));
      L.springs.forEach((s) => busy.add(Math.floor(s.x / TILE)));
      L.npcSpots.forEach((s) => busy.add(Math.floor(s.x / TILE)));
      L.decor.forEach((d) => d.type !== 'tree' && d.type !== 'bush' && busy.add(Math.floor(d.x / TILE)));
      // Dentro de la casa no hay flores ni pasto.
      const inside = (x) => L.interiors.some((i) => x >= i.x0 && x < i.x1);
      for (let c = 1; c < cols - 1; c++) {
        if (busy.has(c) || inside(c * TILE + 8)) continue;
        const r = surfaceRow(c);
        if (r <= 0) continue;
        const n = hash2(c, 3);
        const ox = Math.floor(hash2(c, 9) * 8) - 4;
        if (n < 0.3) L.decor.push({ type: 'flower', x: c * TILE + 8 + ox, y: r * TILE, variant: Math.floor(hash2(c, 5) * 8), phase: hash2(c, 1) * 6 });
        else if (n < 0.5) L.decor.push({ type: 'tuft', x: c * TILE + 8 + ox, y: r * TILE });
      }
      return L;
    },
  };
  return B;
}
