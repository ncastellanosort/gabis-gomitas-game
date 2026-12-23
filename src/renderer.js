// Dibuja el mundo en un canvas de baja resolución (pixel art nítido).

import { TILE, T, GROUND, hash2 } from './level.js';
import { buildSprites, makeCanvas, houseDoor, platformFurniture, PLATFORM_FURNITURE } from './sprites.js';
import { REACT_TIME, THOUGHT_HOLD } from './game.js';
import { DIBUJO } from './navidad/dibujos.js';
import { hatHer, hatHim, antlersArya, snow } from './navidad/comun.js';

const SKY = ['#8ecbff', '#9ed4ff', '#afdcff', '#c1e5ff', '#d4ecff', '#e6f0ff', '#f6eefc', '#ffe9f3', '#ffdfeb'];
const SKY_NIGHT = ['#3b3f8f', '#4347a0', '#4c52ae', '#5960bb', '#6a70c6', '#7d82d0', '#9391d8', '#ab9fde', '#c4ade2'];
const SKY_DUSK = ['#6a58b0', '#8262b6', '#9c6dba', '#b97bbc', '#d58bb6', '#ec9fae', '#f9b6a4', '#ffcc9f', '#ffe0ac'];
const SKY_DAWN = ['#7c8fd6', '#929bdb', '#a9a6dc', '#c3b1d9', '#dcbcd3', '#f0c6c6', '#fbd0b4', '#ffdca6', '#ffe8b0'];
const BG_W = 512;
const MID_PARALLAX = 0.45;
const DOOR = T.DOOR ?? 5; // casilla de la puerta de la casa (nivel 2)
// La casa del nivel 2: altura del alero, del techo y grosor de las paredes (px).
// (La cámara suele estar en y = 60 con ella en el suelo: el techo queda arriba en la pantalla.)
const EAVE = 84, ROOF = 20, OVERHANG = 10, WALL = 6, DOORWAY = 48;
// Muebles de pared: su `y` es el centro sobre la pared. Si el mapa los deja en
// el piso, se cuelgan a esta altura (centro sobre el piso).
const WALL_ITEMS = { window: 46, clock: 80, toolrack: 34 };
// Estaciones ya resueltas (para no ponerles brillitos).
const STATION_DONE = {
  door: (s) => s.door, safe: (s) => s.safe,
  'print-caja': (s) => s.prints?.caja, 'print-ventana': (s) => s.prints?.ventana,
};

export class Renderer {
  constructor(canvas, level, config) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.S = buildSprites(config);
    this.config = config;
    this.menuNavidad = !!config.menuNavidad;
    this.worlds = {};
    this.heads = {}; // dónde quedó cada cabeza en este cuadro (para los gorritos)
    this.cache = {}; // casas y puertas pre-dibujadas por nivel
    this.rainDrops = Array.from({ length: 70 }, (_, i) => ({ bx: hash2(i, 51), by: hash2(i, 52), v: 150 + hash2(i, 53) * 70 }));
    this.setLevel(level);
    this.far = this.buildHills(150, [[18, 2, 1], [9, 5, 2.3]], '#c9b6ee', '#ddd0f7', false);
    this.mid = this.buildHills(176, [[12, 3, 0.5], [5, 7, 4]], '#a6e3b8', '#c6f2cf', true);
    this.clouds = Array.from({ length: 8 }, (_, i) => ({
      x: i * 95 + hash2(i, 1) * 50, y: 8 + hash2(i, 2) * 70, v: 2 + hash2(i, 3) * 4, s: i % 3,
    }));
    this.butterflies = Array.from({ length: 12 }, (_, i) => ({
      x: 120 + i * 270 + hash2(i, 4) * 120, y: 120 + hash2(i, 5) * 50, c: i % 3, ph: hash2(i, 6) * 10,
    }));
    this.resize(320, 180);
  }

  // Cambia de nivel (la capa del mundo se dibuja una vez y se guarda).
  setLevel(level) {
    this.level = level;
    this.mod = DIBUJO[level.id] || null; // niveles de Navidad: su propio dibujo
    this.night = level.theme === 'night';
    this.dusk = level.theme === 'dusk';
    this.snowy = this.dusk && this.menuNavidad; // el menú en diciembre
    this.fog = level.theme === 'fog'; // nivel 3: niebla que va amaneciendo
    this.prepHouse();
    this.world = this.worlds[level.id] || (this.worlds[level.id] = this.mod?.buildWorld ? this.mod.buildWorld(this, level) : this.buildWorld());
    this.thoughtSprites = (level.thoughts || []).map((th) => this.thoughtCanvas(th.c1 - th.c0 + 1));
    this.stars = Array.from({ length: 46 }, (_, i) => ({ x: hash2(i, 31), y: hash2(i, 32) * 0.55, big: hash2(i, 33) > 0.8, ph: hash2(i, 34) * 6 }));
  }

  resize(w, h) {
    this.cv.width = w;
    this.cv.height = h;
    this.ctx.imageSmoothingEnabled = false;
    this.dark = makeCanvas(w, h); // capa de oscuridad para la linterna
  }

  // ---------- Nivel 2 ampliado: la casa, la puerta, los muebles y la lluvia ----------
  // Todo lo que no cambia se calcula aquí una sola vez por nivel.
  prepHouse() {
    const lvl = this.level;
    const ints = lvl.interiors || [];
    const inside = (x, pad) => ints.some((it) => x >= it.x0 - pad && x <= it.x1 + pad);
    const decor = lvl.decor || [];
    const back = (d) => d.type === 'tree' || d.type === 'bush';
    if (this.snowy && !this.snowTrees) {
      this.snowTrees = this.S.trees.map((s) => this.snowCap(s));
      this.snowBushes = this.S.bushes.map((s) => this.snowCap(s));
    }
    this.decorBack = decor.filter((d) => back(d) && !inside(d.x, 24));
    this.decorFront = decor.filter((d) => !back(d) && !inside(d.x, 4));
    this.lamps = this.decorFront.filter((d) => d.type === 'lamp');

    const key = lvl.id;
    const C = this.cache[key] || (this.cache[key] = {});
    if (!C.houses) C.houses = ints.map((it) => this.buildHouse(it));
    this.houses = C.houses;
    const dr = lvl.door;
    if (dr && !C.door) {
      const hh = (dr.r1 - dr.r0 + 1) * TILE;
      C.door = { closed: houseDoor(hh, false), open: houseDoor(hh, true) };
    }
    this.doorSp = dr ? C.door : null;

    // Muebles: se resuelve dónde queda el borde de abajo de cada uno.
    // Mesón, lavadora y cama encima de una tabla de madera se vuelven la
    // plataforma: el sprite se hace a la medida y la tabla no se pinta (coveredWood).
    this.coveredWood = new Set();
    if (!C.furnSp) C.furnSp = {};
    this.furn = (lvl.furniture || []).map((f) => {
      let sp = this.S.furniture[f.type];
      if (!sp) return null;
      const hs = this.houses.find((h) => f.x >= h.it.x0 - 8 && f.x <= h.it.x1 + 8);
      const floorY = hs ? hs.floorY : this.surfaceY(Math.floor(f.x / TILE)) ?? GROUND * TILE;
      let x = Math.round(f.x);
      let bottom = f.y ?? floorY;
      if (WALL_ITEMS[f.type] != null) {
        const center = f.y != null && f.y < floorY - 8 ? f.y : floorY - WALL_ITEMS[f.type];
        bottom = center + (sp.h >> 1);
      } else if (PLATFORM_FURNITURE[f.type] != null && f.y != null && f.y < floorY - 4) {
        const row = Math.round(f.y / TILE);
        let c0 = Math.floor(f.x / TILE), c1 = c0, w = sp.w;
        if (lvl.tileAt(c0, row) === T.WOOD) {
          while (lvl.tileAt(c0 - 1, row) === T.WOOD) c0--;
          while (lvl.tileAt(c1 + 1, row) === T.WOOD) c1++;
          for (let c = c0; c <= c1; c++) this.coveredWood.add(row * lvl.cols + c);
          w = (c1 - c0 + 1) * TILE;
          x = ((c0 + c1 + 1) * TILE) / 2;
        }
        const body = Math.round(floorY - row * TILE);
        const k = `${f.type}:${w}:${body}`;
        sp = C.furnSp[k] || (C.furnSp[k] = platformFurniture(f.type, w, body));
        bottom = floorY;
      }
      return { sp, x, bottom: Math.round(bottom), flip: f.flip || f.facing < 0 };
    }).filter(Boolean);

    // Charquitos en la zona de lluvia.
    this.puddles = [];
    if (lvl.rain) {
      for (let col = Math.floor(lvl.rain.x0 / TILE); col <= Math.floor(lvl.rain.x1 / TILE); col++) {
        if (hash2(col, 61) < 0.5) continue;
        const y = this.surfaceY(col, true);
        if (y == null) continue;
        this.puddles.push({ x: col * TILE + 2 + Math.floor(hash2(col, 62) * 6), y, w: 5 + Math.floor(hash2(col, 63) * 6), ph: hash2(col, 64) * 3 });
      }
    }
  }

  // Borde de arriba del suelo en una columna. fromTop: la primera superficie
  // desde arriba; si no, la del suelo que llega hasta el fondo del nivel.
  surfaceY(col, fromTop = false) {
    const lvl = this.level;
    const solid = (r) => lvl.tileAt(col, r) === T.SOLID;
    if (fromTop) {
      for (let r = 0; r < lvl.rows; r++) if (solid(r)) return r * TILE;
      return null;
    }
    let r = lvl.rows - 1;
    if (!solid(r)) return null;
    while (r > 0 && solid(r - 1)) r--;
    return r * TILE;
  }

  // Nombre de la habitación en x (o 'casa' si está dentro sin habitación; null si afuera).
  roomAt(x) {
    const lvl = this.level;
    if (!(lvl.interiors || []).some((it) => x >= it.x0 && x < it.x1)) return null;
    const rm = (lvl.rooms || []).find((r) => x >= r.x0 && x < r.x1);
    return rm ? rm.name : 'casa';
  }

  floorFor(it) {
    const d = this.level.door;
    if (d && d.col * TILE >= it.x0 - 48 && d.col * TILE <= it.x1 + 48) return (d.r1 + 1) * TILE;
    return this.surfaceY(Math.floor((it.x0 + it.x1) / 2 / TILE)) ?? GROUND * TILE;
  }

  // La casa vista en corte: techo, paredes de afuera en los bordes y, por dentro,
  // papel de colgadura distinto en cada habitación con su zócalo.
  buildHouse(it) {
    const lvl = this.level;
    const H = lvl.height;
    const floorY = this.floorFor(it);
    const d = lvl.door;
    const dL = d ? d.col * TILE : 0;
    const doorLeft = !!d && Math.abs(dL - it.x0) <= 48;
    const doorRight = !!d && !doorLeft && Math.abs(dL + TILE - it.x1) <= 48;
    let wl0 = it.x0 - WALL, wl1 = it.x0, wr0 = it.x1, wr1 = it.x1 + WALL;
    if (doorLeft) { wl0 = Math.min(wl0, dL - 3); wl1 = Math.max(wl1, dL + TILE + 3); }
    if (doorRight) { wr0 = Math.min(wr0, dL - 3); wr1 = Math.max(wr1, dL + TILE + 3); }
    const X0 = wl0 - OVERHANG, X1 = wr1 + OVERHANG;
    const c = makeCanvas(X1 - X0, H);
    const x = c.getContext('2d');
    const r = (col, px, py, pw = 1, ph = 1) => { x.fillStyle = col; x.fillRect(px - X0, py, pw, ph); };
    const top = EAVE;

    // Tramos de pared por habitación
    const rooms = (lvl.rooms || []).filter((rm) => rm.x1 > wl1 && rm.x0 < wr0).sort((a, b) => a.x0 - b.x0);
    const segs = [];
    let at = wl1;
    for (const rm of rooms) {
      const a = Math.max(at, rm.x0), b = Math.min(wr0, rm.x1);
      if (a > at) segs.push([at, a, 'casa']);
      if (b > a) segs.push([a, b, rm.name]);
      at = Math.max(at, b);
    }
    if (at < wr0) segs.push([at, wr0, 'casa']);
    for (const [a, b, name] of segs) this.wallpaper(r, a, b, top, floorY, name);
    // Paredes entre habitaciones: un arco abierto (se puede pasar)
    for (let i = 1; i < segs.length; i++) {
      const bx = segs[i][0];
      r('#cdb8a2', bx - 3, top, 6, floorY - DOORWAY - top);
      r('#8a5a44', bx - 4, floorY - DOORWAY, 8, 2);
      r('#8a5a44', bx - 4, floorY - DOORWAY, 1, DOORWAY); r('#8a5a44', bx + 3, floorY - DOORWAY, 1, DOORWAY);
    }
    // Paredes de afuera (madera lila con tablillas). Del lado sin puerta queda un vano abierto.
    const outer = (a, b, withDoor) => {
      const y1 = withDoor ? floorY : floorY - DOORWAY;
      r('#9d7cc9', a, top, b - a, y1 - top);
      for (let yy = top + 3; yy < y1; yy += 4) r('#876ab3', a, yy, b - a, 1);
      r('#fff7ea', a, top, 1, y1 - top); r('#fff7ea', b - 1, top, 1, y1 - top);
      if (!withDoor) {
        r('#fff7ea', a, y1, b - a, 2);
        r('#8a5a44', a, y1 + 2, 1, DOORWAY - 2); r('#8a5a44', b - 1, y1 + 2, 1, DOORWAY - 2);
      } else if (d) {
        // farolito apagado sobre la puerta
        r('#4a3a5a', dL + 6, d.r0 * TILE - 9, 4, 1); r('#cfc8dc', dL + 6, d.r0 * TILE - 8, 4, 4);
      }
    };
    outer(wl0, wl1, doorLeft);
    outer(wr0, wr1, doorRight);
    // Viga del techo y techo de tejas (trapecio)
    r('#6e4535', wl0, top - 4, wr1 - wl0, 4); r('#8a5a44', wl0, top - 4, wr1 - wl0, 1);
    for (let i = 0; i < ROOF; i++) {
      const y = top - 4 - ROOF + i;
      const inset = ROOF - 1 - i;
      const col = i === 0 ? '#c25b6e' : i === ROOF - 1 ? '#5e2b38' : Math.floor(i / 3) % 2 ? '#a3485a' : '#8a3a4a';
      r(col, X0 + inset, y, X1 - X0 - inset * 2, 1);
      if (i % 3 === 2 && i < ROOF - 1) for (let px = X0 + inset + (Math.floor(i / 3) % 2 ? 2 : 5); px < X1 - inset - 1; px += 6) r('#6e2d3c', px, y, 1, 1);
    }
    const chx = X0 + Math.round((X1 - X0) * 0.78);
    r('#8a5a44', chx, top - 4 - ROOF - 10, 10, 14); r('#a8744a', chx, top - 4 - ROOF - 10, 2, 14);
    r('#6e4535', chx - 1, top - 4 - ROOF - 12, 12, 2);
    return { x0: X0, x1: X1, c, floorY, it };
  }

  wallpaper(r, a, b, top, floorY, name) {
    const w = b - a, hh = floorY - top;
    if (w <= 0) return;
    if (name === 'cocina') {
      r('#f3ecdc', a, top, w, hh);
      for (let y = top + 6, k = 0; y < floorY - 40; y += 8, k++) for (let px = a + (k % 2 ? 2 : 6); px < b; px += 8) r('#e6d8bc', px, y, 1, 1);
      // baldosas detrás del mesón
      for (let y = floorY - 40; y < floorY; y += 6)
        for (let px = a; px < b; px += 6) r(((px - a) / 6 + (y - floorY) / 6) % 2 ? '#ffffff' : '#cfe9ff', px, y, Math.min(6, b - px), 6);
      for (let y = floorY - 40; y < floorY; y += 6) r('#b5c6d9', a, y, w, 1);
    } else if (name === 'lavanderia') {
      r('#cfeef0', a, top, w, hh);
      for (let k = 0; k < w / 10; k++) {
        const px = a + Math.floor(hash2(k + a, 71) * w), py = top + 6 + Math.floor(hash2(k + a, 72) * (hh - 20));
        r('#ffffff', px, py - 1, 2, 1); r('#ffffff', px - 1, py, 1, 2); r('#ffffff', px + 2, py, 1, 2); r('#ffffff', px, py + 2, 2, 1);
      }
    } else if (name === 'cuarto') {
      r('#ffd9e8', a, top, w, hh);
      for (let px = a + 2; px < b; px += 8) r('#ffc2da', px, top, Math.min(3, b - px), hh);
      for (let k = 0; k < w / 24; k++) {
        const px = a + 4 + k * 24, py = top + 18 + (k % 3) * 30;
        if (px + 3 > b) break;
        r('#ff8fbd', px, py, 1, 1); r('#ff8fbd', px + 2, py, 1, 1); r('#ff8fbd', px, py + 1, 3, 1); r('#ff8fbd', px + 1, py + 2, 1, 1);
      }
    } else if (name === 'garaje') {
      r('#b9b6c4', a, top, w, hh);
      for (let y = top + 7, row = 0; y < floorY; y += 8, row++) {
        r('#9a97a8', a, y, w, 1);
        for (let px = a + (row % 2 ? 8 : 0); px < b; px += 16) r('#9a97a8', px, y - 7, 1, 7);
      }
      r('#ffd23f', a, floorY - 14, w, 2); r('#3b2244', a, floorY - 13, w, 1); // franja de seguridad
    } else {
      r('#e3d7f5', a, top, w, hh);
      for (let y = top + 8, k = 0; y < floorY; y += 10, k++) for (let px = a + (k % 2 ? 3 : 8); px < b; px += 10) r('#cdbbee', px, y, 1, 1);
    }
    // moldura arriba y zócalo abajo
    r('#fff7ea', a, top, w, 2);
    r('#8a5a44', a, floorY - 5, w, 5); r('#a8744a', a, floorY - 5, w, 1);
  }

  // ---------- Capas pre-dibujadas ----------
  // Copia de un sprite con nieve encima (los primeros píxeles de cada columna).
  snowCap(src) {
    const c = makeCanvas(src.width, src.height);
    const x = c.getContext('2d');
    x.drawImage(src, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    for (let px = 0; px < c.width; px++) {
      let y = 0;
      while (y < c.height && d[(y * c.width + px) * 4 + 3] < 128) y++;
      if (y > c.height * 0.6) continue;
      const n = 3 + Math.floor(hash2(px >> 1, 17) * 4);
      x.fillStyle = '#ffffff'; x.fillRect(px, y, 1, n);
      x.fillStyle = '#d5e0f7'; x.fillRect(px, y + n, 1, 1);
    }
    return c;
  }

  buildHills(base, waves, color, light, withTrees) {
    const H = this.level.height;
    const c = makeCanvas(BG_W, H);
    const x = c.getContext('2d');
    const top = (px) => Math.round(base + waves.reduce((s, [a, k, ph]) => s + a * Math.sin((px / BG_W) * Math.PI * 2 * k + ph), 0));
    if (withTrees) {
      for (let i = 0; i < 9; i++) {
        const px = Math.floor(i * (BG_W / 9) + hash2(i, 11) * 30);
        const y = top(px);
        const r = 5 + Math.floor(hash2(i, 12) * 4);
        x.fillStyle = '#9a86b8';
        x.fillRect(px, y - 8, 2, 10);
        x.fillStyle = i % 2 ? '#ffb7d3' : '#8ed6a8';
        for (let dy = -r; dy <= r; dy++) {
          const half = Math.floor(Math.sqrt(r * r - dy * dy));
          x.fillRect(px + 1 - half, y - 8 - r + dy, half * 2, 1);
        }
        x.fillStyle = i % 2 ? '#ffd3e5' : '#b4ecc6';
        x.fillRect(px - 2, y - 11 - r, 3, 2);
      }
    }
    for (let px = 0; px < BG_W; px++) {
      const y = top(px);
      x.fillStyle = color;
      x.fillRect(px, y, 1, H - y);
      x.fillStyle = light;
      x.fillRect(px, y, 1, 2);
    }
    c.top = top; // para poner a alguien de pie sobre la colina
    return c;
  }

  // Nube gris de pensamiento (n casillas de ancho), con sus tres puntitos.
  thoughtCanvas(n) {
    const c = makeCanvas(n * TILE, 12);
    const x = c.getContext('2d');
    const bump = [2, 1, 0, 0, 0, 0, 1, 2, 2, 1, 0, 0, 0, 0, 1, 2];
    for (let k = 0; k < n; k++) {
      const lf = k > 0, rt = k < n - 1;
      for (let px = 0; px < TILE; px++) {
        let top = bump[px], bottom = 10 - [0, 1, 1, 0][px % 4];
        if (!lf) { top += [5, 3, 1][px] || 0; bottom -= [3, 1][px] || 0; }
        if (!rt) { top += [5, 3, 1][15 - px] || 0; bottom -= [3, 1][15 - px] || 0; }
        for (let py = top; py <= bottom; py++) {
          x.fillStyle = py === bottom ? '#6f6c7c' : py >= bottom - 2 ? '#8f8c9c' : '#aeabba';
          x.fillRect(k * TILE + px, py, 1, 1);
        }
      }
    }
    x.fillStyle = '#6f6c7c';
    const mid = (n * TILE) >> 1;
    for (const d of [-4, 0, 4]) x.fillRect(mid + d - 1, 5, 2, 2);
    return c;
  }

  buildWorld() {
    const lvl = this.level;
    const c = makeCanvas(lvl.width, lvl.height);
    const x = c.getContext('2d');
    for (const s of lvl.shades) {
      x.fillStyle = 'rgba(72, 48, 110, 0.32)';
      x.fillRect(s.x, s.y, s.w, s.h);
    }
    for (let r = 0; r < lvl.rows; r++) {
      for (let col = 0; col < lvl.cols; col++) {
        const t = lvl.tileAt(col, r);
        // Dentro de la casa el suelo es piso y las tablas son estantes de madera.
        // La puerta (T.DOOR) no se pinta aquí: se dibuja encima en cada cuadro.
        const room = lvl.interiors ? this.roomAt(col * TILE + TILE / 2) : null;
        if (t === T.SOLID) {
          if (!room) this.paintGround(x, col, r);
          else if (r * TILE < this.houseFloorAt(col * TILE)) this.paintHouseWall(x, col, r);
          else this.paintFloor(x, col, r, room);
        } else if (t === T.WOOD) {
          if (!this.coveredWood?.has(r * lvl.cols + col)) this.paintWood(x, col, r, !!room);
        }
        else if (t === T.CLOUD) this.paintCloud(x, col, r);
      }
    }
    return c;
  }

  // Solo el terreno cuenta como vecino (la puerta no: el piso bajo ella lleva su borde).
  solidTile(c, r) {
    const lvl = this.level;
    return r >= lvl.rows || c < 0 || c >= lvl.cols || lvl.tileAt(c, r) === T.SOLID;
  }

  // Piso de la casa: tablas de madera, baldosas en la cocina, cemento en el garaje.
  paintFloor(x, col, row, room) {
    const s = (c, r) => this.solidTile(c, r);
    const up = s(col, row - 1), dn = s(col, row + 1), lf = s(col - 1, row), rt = s(col + 1, row);
    const x0 = col * TILE, y0 = row * TILE;
    for (let py = 0; py < TILE; py++) {
      for (let px = 0; px < TILE; px++) {
        const wx = x0 + px, wy = y0 + py;
        let color = hash2(wx, wy) < 0.05 ? '#5e382b' : '#6e4535';
        if ((!lf && px === 0) || (!rt && px === 15) || (!dn && py === 15)) color = '#4a2e24';
        if (!up && py < 5) {
          if (room === 'garaje') color = py === 0 ? '#d6d4e2' : hash2(wx, wy + 3) < 0.08 ? '#8a8798' : '#a7a4b3';
          else if (room === 'cocina') color = py === 0 ? '#ffffff' : (Math.floor(wx / 4) + (py > 2 ? 1 : 0)) % 2 ? '#3b2244' : '#f1f0f6';
          else color = py === 0 ? '#e9b887' : (wx + (row % 2) * 5) % 12 === 0 ? '#8a5a44' : py === 4 ? '#a8744a' : '#c98f5a';
          if (py === 4 && (room === 'garaje' || room === 'cocina')) color = '#5e382b';
        }
        x.fillStyle = color;
        x.fillRect(wx, wy, 1, 1);
      }
    }
  }

  houseFloorAt(x) {
    const hs = this.houses.find((h) => x >= h.it.x0 && x < h.it.x1);
    return hs ? hs.floorY : GROUND * TILE;
  }

  // Bloques sólidos de la casa por encima del piso (la fachada sobre la puerta):
  // tablillas lilas como la pared de afuera; por encima del techo, ladrillo de chimenea.
  paintHouseWall(x, col, row) {
    const s = (c, r) => this.solidTile(c, r);
    const lf = s(col - 1, row), rt = s(col + 1, row), up = s(col, row - 1) && row > 0;
    const x0 = col * TILE, y0 = row * TILE;
    const brick = y0 + TILE <= EAVE - 4;
    for (let py = 0; py < TILE; py++) {
      for (let px = 0; px < TILE; px++) {
        const wx = x0 + px, wy = y0 + py;
        let color;
        if (brick) {
          const course = Math.floor(wy / 4);
          const mortar = wy % 4 === 3 || (wx + (course % 2) * 4) % 8 === 0;
          color = mortar ? '#6e4535' : hash2(wx >> 2, course) > 0.8 ? '#a85a48' : '#94493c';
          if (!up && py < 2) color = '#5e382b';
        } else {
          color = wy % 4 === 3 ? '#876ab3' : '#9d7cc9';
        }
        if ((!lf && px === 0) || (!rt && px === 15)) color = brick ? '#5e382b' : '#fff7ea';
        x.fillStyle = color;
        x.fillRect(wx, wy, 1, 1);
      }
    }
  }

  paintGround(x, col, row) {
    const lvl = this.level;
    const solid = (c, r) => this.solidTile(c, r);
    const up = solid(col, row - 1), dn = solid(col, row + 1), lf = solid(col - 1, row), rt = solid(col + 1, row);
    const x0 = col * TILE, y0 = row * TILE;
    for (let py = 0; py < TILE; py++) {
      for (let px = 0; px < TILE; px++) {
        const wx = x0 + px, wy = y0 + py;
        const n = hash2(wx, wy);
        let color = wy > 216 ? '#c1876b' : '#c98f72';
        if (n < 0.035) color = '#d9a585';
        // piedritas sueltas en vez de ruido fino
        const stone = hash2(Math.floor(wx / 4), Math.floor(wy / 3) + 40);
        if (stone > 0.955) color = (wx % 4 === 3 || wy % 3 === 2) ? '#a96d52' : '#b57a5d';
        if ((!lf && px === 0) || (!rt && px === 15) || (!dn && py === 15)) color = '#8a5a48';
        if (!up) {
          const depth = 4 + [0, 0, 1, 2, 2, 1][wx % 6];
          if (py === 0 && ((!lf && px === 0) || (!rt && px === 15))) continue;
          if (this.snowy) {
            if (py < depth) color = '#ffffff';
            else if (py === depth) color = '#d5e0f7';
          } else if (py === 0) color = '#c9f7b0';
          else if (py < depth - 1) color = hash2(wx, wy + 9) > 0.9 ? '#a6eca0' : '#86db8f';
          else if (py === depth - 1) color = '#55b877';
          else if (py === depth) color = '#b07558';
        }
        x.fillStyle = color;
        x.fillRect(wx, wy, 1, 1);
      }
    }
  }

  paintWood(x, col, row, shelf = false) {
    const lvl = this.level;
    const lf = lvl.tileAt(col - 1, row) === T.WOOD, rt = lvl.tileAt(col + 1, row) === T.WOOD;
    const x0 = col * TILE, y0 = row * TILE;
    // Afuera: tablitas rosadas. En la casa: estante de madera café.
    const rows = shelf ? ['#f3d9b1', '#e9b887', '#c98f5a', '#c98f5a', '#a8744a', '#6e4535'] : ['#fff0f6', '#ffc2da', '#ffb3d1', '#ffb3d1', '#ff8fbd', '#d95f95'];
    const edge = shelf ? '#5e382b' : '#b8457a', seam = shelf ? '#a8744a' : '#ff8fbd';
    for (let py = 0; py < 6; py++) {
      for (let px = 0; px < TILE; px++) {
        const edgeL = !lf && px === 0, edgeR = !rt && px === 15;
        if ((edgeL || edgeR) && (py === 0 || py === 5)) continue;
        let color = rows[py];
        if (edgeL || edgeR) color = edge;
        else if (px % 8 === 7 && py > 0 && py < 5) color = seam;
        x.fillStyle = color;
        x.fillRect(x0 + px, y0 + py, 1, 1);
      }
    }
    // corazoncito tallado y soportes
    x.fillStyle = shelf ? '#fff7ea' : '#ffffff';
    x.fillRect(x0 + 3, y0 + 2, 1, 1); x.fillRect(x0 + 5, y0 + 2, 1, 1); x.fillRect(x0 + 4, y0 + 3, 1, 1);
    x.fillStyle = edge;
    if (!lf) { x.fillRect(x0 + 2, y0 + 6, 3, 1); x.fillRect(x0 + 2, y0 + 7, 2, 1); x.fillRect(x0 + 2, y0 + 8, 1, 1); }
    if (!rt) { x.fillRect(x0 + 11, y0 + 6, 3, 1); x.fillRect(x0 + 12, y0 + 7, 2, 1); x.fillRect(x0 + 13, y0 + 8, 1, 1); }
  }

  paintCloud(x, col, row) {
    const lvl = this.level;
    const lf = lvl.tileAt(col - 1, row) === T.CLOUD, rt = lvl.tileAt(col + 1, row) === T.CLOUD;
    const x0 = col * TILE, y0 = row * TILE;
    const bump = [2, 1, 0, 0, 0, 0, 1, 2, 2, 1, 0, 0, 0, 0, 1, 2];
    for (let px = 0; px < TILE; px++) {
      let top = bump[px], bottom = 10 - [0, 1, 1, 0][px % 4];
      if (!lf) { top += [5, 3, 1][px] || 0; bottom -= [3, 1][px] || 0; }
      if (!rt) { top += [5, 3, 1][15 - px] || 0; bottom -= [3, 1][15 - px] || 0; }
      for (let py = top; py <= bottom; py++) {
        x.fillStyle = py === bottom ? '#a9c6ef' : py >= bottom - 2 ? '#dbe9ff' : '#ffffff';
        x.fillRect(x0 + px, y0 + py, 1, 1);
      }
    }
  }

  // ---------- Cuadro completo ----------
  draw(g) {
    const ctx = this.ctx;
    const w = this.cv.width, h = this.cv.height;
    const lvl = this.level;
    const cx = Math.round(g.cam.x), cy = Math.round(g.cam.y);
    const t = g.time;
    this.g = g; this.cx = cx; this.cy = cy; this.w = w; this.h = h;
    this.heads = {};
    if (this.mod?.draw) { this.mod.draw(this, g); return; }

    // Cielo en franjas
    const night = this.night;
    const fog = this.fog;
    const gray = fog ? 1 - g.color : 0; // cuánto gris le queda al mundo
    const sky = night ? SKY_NIGHT : this.dusk ? SKY_DUSK : fog ? SKY_DAWN : SKY;
    const band = Math.ceil((h * 0.85) / SKY.length);
    sky.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.fillRect(0, i * band, w, i === SKY.length - 1 ? h : band);
    });
    // Sol (en el nivel 3 sale detrás de las colinas a medida que vuelve el color)
    const sx = Math.round(w * 0.8);
    const sy = (fog ? Math.round(h * (0.74 - 0.52 * g.sun)) : this.dusk ? Math.round(h * 0.46) : 30) - Math.round(cy * 0.05);
    if (fog) {
      ctx.fillStyle = '#fff1c9';
      ctx.globalAlpha = 0.25 + 0.25 * g.sun; this.disc(sx, sy, 24);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#ffe2a8'; this.disc(sx, sy, 15);
      ctx.fillStyle = '#ffd07a'; this.disc(sx, sy, 11);
    } else if (night) {
      for (const st of this.stars) {
        if (Math.sin(t * 1.5 + st.ph) < -0.6) continue; // titilan
        const px = Math.round(st.x * w), py = Math.round(st.y * h);
        if (st.big) this.spark(px, py, '#ffffff', false);
        else { ctx.fillStyle = '#ffffff'; ctx.fillRect(px, py, 1, 1); }
      }
      ctx.fillStyle = '#ffffff'; this.disc(sx, sy, 13);
      ctx.fillStyle = sky[0]; this.disc(sx + 6, sy - 3, 11); // luna creciente
    } else {
      ctx.fillStyle = '#fff9dc'; this.disc(sx, sy, 15);
      ctx.fillStyle = '#fff2b0'; this.disc(sx, sy, 11);
    }

    // Nubes y colinas con parallax
    for (const c of this.clouds) {
      const P = w + 160;
      const x = ((((c.x * 1.7 - cx * 0.12 + t * c.v) % P) + P) % P) - 80;
      ctx.drawImage(this.S.clouds[c.s], Math.round(x), Math.round(c.y - cy * 0.08));
    }
    const cyMax = lvl.height - h;
    this.tiled(this.far, 0.2, h - lvl.height + Math.round((cyMax - cy) * 0.75));
    const farY = h - lvl.height + Math.round((cyMax - cy) * 0.75);
    const midY = h - lvl.height + Math.round((cyMax - cy) * 0.45);
    this.tiled(this.mid, MID_PARALLAX, midY);
    if (fog) {
      this.farHim(g, midY, farY);
      // Niebla sobre el fondo: se levanta con el color.
      ctx.fillStyle = '#dedce6';
      ctx.globalAlpha = gray * 0.55;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }

    // Decoración de fondo, mundo, decoración frontal
    for (const d of this.decorBack) {
      const x = d.x - cx;
      if (x < -50 || x > w + 50) continue;
      if (d.type === 'tree') { const s = (this.snowy ? this.snowTrees : this.S.trees)[d.variant]; ctx.drawImage(s, x - (s.width >> 1), d.y - cy - s.height + 2); }
      else if (d.type === 'bush') { const s = (this.snowy ? this.snowBushes : this.S.bushes)[d.variant]; ctx.drawImage(s, x - (s.width >> 1), d.y - cy - s.height + 2); }
    }
    this.garland(t);
    this.drawHouses();
    const wh = Math.min(h, lvl.height - cy);
    ctx.drawImage(this.world, cx, cy, w, wh, 0, 0, w, wh);
    if (wh < h) { ctx.fillStyle = '#c1876b'; ctx.fillRect(0, wh, w, h - wh); } // más tierra bajo el nivel
    this.drawPuddles(t);
    for (const d of this.decorFront) {
      const x = d.x - cx;
      if (x < -20 || x > w + 20) continue;
      if (this.snowy && (d.type === 'flower' || d.type === 'tuft')) continue;
      if (d.type === 'flower') {
        const f = this.S.flowers[d.variant][Math.sin(t * 1.6 + d.phase) > 0.3 ? 1 : 0];
        ctx.drawImage(f.c, x - 3, d.y - cy - f.h + 1);
      } else if (d.type === 'tuft') ctx.drawImage(this.S.tuft.c, x - 3, d.y - cy - 3);
      else if (d.type === 'sign') ctx.drawImage(this.S.sign.c, x - 7, d.y - cy - 15);
      else if (d.type === 'lamp') {
        ctx.fillStyle = '#4a3a5a'; ctx.fillRect(x - 1, d.y - cy - 30, 2, 31); ctx.fillRect(x - 3, d.y - cy - 1, 6, 2);
        ctx.fillRect(x - 3, d.y - cy - 38, 6, 2); ctx.fillRect(x - 4, d.y - cy - 31, 8, 2);
      }
    }
    if (fog) {
      this.drawBench(g);
      this.drawThoughts(g);
    }
    this.drawHouseBits(g);
    // Al atardecer el paisaje se tiñe de un tono cálido.
    if (this.dusk) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = '#ffd0c2';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
    }
    // De noche: todo el paisaje se tiñe de azul; lo que brilla se dibuja después.
    if (night) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.fillStyle = '#8f96dc';
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      this.lampGlows(t, 1);
    }
    if (lvl.scene) this.crimeScene(lvl.scene);
    this.drawPlacas(g);
    for (const b of this.butterflies) {
      if (this.snowy || (fog && g.color < 0.5)) break; // las mariposas vuelven con el color
      const x = Math.round(b.x + Math.sin(t * 0.7 + b.ph) * 30 - cx);
      if (x < -10 || x > w + 10) continue;
      const y = Math.round(b.y + Math.sin(t * 1.9 + b.ph) * 9 - cy);
      if (night) { // luciérnagas
        if (Math.sin(t * 3 + b.ph) > -0.2) { ctx.fillStyle = '#fff3a6'; ctx.fillRect(x, y, 2, 2); }
      } else ctx.drawImage(this.S.butterflies[b.c][Math.floor(t * 8 + b.ph) % 2].c, x, y);
    }

    // Honguitos
    lvl.springs.forEach((s, i) => {
      const down = g.springAnim[i] > 0.18;
      const sp = this.S.spring[down ? 1 : 0];
      ctx.drawImage(sp.c, s.x - 8 - cx, s.base - sp.h - cy);
    });

    // Nivel 3: todo lo de atrás pierde el color según lo gris que esté ella por dentro.
    // Los farolitos, los pedacitos, las gotitas y los personajes se dibujan después: siempre tienen color.
    if (fog) {
      this.desaturate(0, 0, w, h, gray);
      ctx.fillStyle = '#ecebf2';
      ctx.globalAlpha = gray * 0.16;
      ctx.fillRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      this.lampGlows(t, 0.8);
    }

    // Corazoncitos (gotitas de pintura en el nivel 3) y gomitas
    for (let i = 0; i < g.hearts.length; i++) {
      const hh = g.hearts[i];
      if (hh.collected) continue;
      const x = hh.x - cx;
      if (x < -10 || x > w + 10) continue;
      const s = fog ? this.S.drops[i % this.S.drops.length] : this.S.hearts[1];
      ctx.drawImage(s.c, x - (s.w >> 1), Math.round(hh.y - 3 + Math.sin(t * 3 + i) * 1.5) - cy);
    }
    g.gomitas.forEach((gm, i) => {
      if (gm.collected) return;
      const x = gm.x - cx;
      if (x < -20 || x > w + 20) return;
      const y = Math.round(gm.y + Math.sin(t * 2.6 + i * 1.3) * 3) - cy;
      const pulse = Math.floor(t * 3 + i) % 2;
      const gl = this.S.glow[pulse];
      ctx.globalAlpha = 0.38;
      ctx.drawImage(gl, x - (gl.width >> 1), y - (gl.height >> 1));
      ctx.globalAlpha = 1;
      const sp = gm.kind ? this.S.pieces[gm.kind] : this.S.gomitas[gm.color % this.S.gomitas.length];
      ctx.drawImage(sp.c, x - (sp.w >> 1), y - (sp.h >> 1));
      // destellos que giran alrededor
      for (let k = 0; k < 3; k++) {
        const a = t * 2.2 + (k * Math.PI * 2) / 3 + i;
        if (Math.floor(t * 6 + k) % 3 === 0) continue;
        this.spark(Math.round(x + Math.cos(a) * 12), Math.round(y + Math.sin(a) * 10), '#ffffff', k === 0);
      }
    });

    // Pistas del caso
    (g.clues || []).forEach((c, i) => {
      if (c.collected || c.hidden || c.uv) return; // las de UV se dibujan con la linterna (uvLayer)
      const x = c.x - cx;
      if (x < -20 || x > w + 20) return;
      const sp = this.S.clues[c.kind] || this.S.clues.foto;
      const y = Math.round(c.y + Math.sin(t * 2.6 + i * 1.3) * 2) - cy;
      const gl = this.S.glow[Math.floor(t * 3 + i) % 2];
      ctx.globalAlpha = 0.38;
      ctx.drawImage(gl, x - (gl.width >> 1), y - (gl.height >> 1));
      ctx.globalAlpha = 1;
      ctx.drawImage(sp.c, x - (sp.w >> 1), y - (sp.h >> 1));
      for (let k = 0; k < 3; k++) {
        const a = t * 2.2 + (k * Math.PI * 2) / 3 + i;
        if (Math.floor(t * 6 + k) % 3 === 0) continue;
        this.spark(Math.round(x + Math.cos(a) * 12), Math.round(y + Math.sin(a) * 10), '#fff3a6', k === 0);
      }
    });
    this.drawCase(g);
    this.drawHim(g);
    if (this.snowy) hatHim(this);
    this.drawArya(g);
    if (this.snowy) antlersArya(this);
    this.drawHer(g);
    if (this.snowy) hatHer(this);
    if (g.ending && g.ending.love) {
      const mx = Math.round((g.player.x + g.npc.x) / 2) - cx;
      const up = Math.min(1, (g.ending.t - 3) / 1.2);
      const y = Math.round(g.player.y - 34 - up * 14 + Math.sin(t * 3) * 2) - cy;
      const hb = this.S.heartBig;
      if (Math.floor(t * 4) % 4 === 0) ctx.drawImage(hb.c, 0, 0, hb.w, hb.h, mx - 8, y - 1, hb.w + 2, hb.h + 2);
      else ctx.drawImage(hb.c, mx - 7, y);
    }

    // Agua
    for (const [c0, c1] of lvl.pits) {
      const x0 = c0 * TILE - cx, x1 = (c1 + 1) * TILE - cx;
      if (x1 < 0 || x0 > w) continue;
      const wy = lvl.waterY - cy;
      const a = Math.max(0, x0), b = Math.min(w, x1);
      ctx.fillStyle = night ? '#5a78d6' : '#7fc8f8'; ctx.fillRect(a, wy + 1, b - a, h - wy);
      ctx.fillStyle = night ? '#4660bd' : '#62b3ee'; ctx.fillRect(a, wy + 12, b - a, h - wy);
      for (let x = a; x < b; x += 4) {
        const wx = x + cx;
        const o = Math.round(Math.sin(wx / 9 + t * 2.4) * 1.2);
        ctx.fillStyle = night ? '#c9d6ff' : '#d6f1ff'; ctx.fillRect(x, wy + o, Math.min(4, b - x), 1);
        ctx.fillStyle = night ? '#8ea6f0' : '#a5dcff'; ctx.fillRect(x, wy + o + 1, Math.min(4, b - x), 1);
        if (hash2(Math.floor(wx / 4), 77) > 0.86) { ctx.fillStyle = night ? '#8ea6f0' : '#b9e6ff'; ctx.fillRect(x, wy + 7 + (Math.floor(t * 2 + wx) % 3), 3, 1); }
      }
      if (fog) this.desaturate(a, wy - 2, b - a, h - wy + 2, gray);
    }
    if (fog) {
      this.reflection(g);
      this.mist(g, gray);
    }

    this.drawRain(t);
    if (night) this.flashlight(g);
    this.lightning(t);
    this.stationIcons(g);
    this.talkIcons(g);
    this.drawParticles(g);

    if (this.snowy) { snow(this, t, { n: 60 }); return; }
    // Pétalos flotando (en espacio de pantalla); en el nivel 3 llegan con el color
    const petals = fog ? Math.round(12 * Math.max(0, g.color - 0.3) / 0.7) : 12;
    for (let i = 0; i < petals; i++) {
      const px = (((hash2(i, 21) * (w + 40) - t * (8 + i) - cx * 0.6) % (w + 40)) + w + 40) % (w + 40) - 20;
      if (this.houses.length && this.roomAt(px + cx)) continue; // dentro de la casa no hay pétalos
      const py = (hash2(i, 22) * h + t * (9 + (i % 4) * 3) + Math.sin(t + i) * 6) % h;
      ctx.fillStyle = i % 3 ? '#ffc2da' : '#ffffff';
      ctx.fillRect(Math.round(px), Math.round(py), 2, 1);
    }
  }

  // Quita color (amt 0 = nada, 1 = blanco y negro) a lo ya dibujado en ese rectángulo.
  desaturate(x, y, w, h, amt) {
    if (amt <= 0.005 || w <= 0 || h <= 0) return;
    const ctx = this.ctx;
    ctx.globalCompositeOperation = 'saturation';
    ctx.globalAlpha = Math.min(1, amt);
    ctx.fillStyle = '#808080';
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // Halo cálido de los faroles (de noche en el nivel 2; con niebla en el nivel 3).
  lampGlows(t, k) {
    const ctx = this.ctx;
    for (const d of this.lamps) {
      const x = d.x - this.cx;
      if (x < -40 || x > this.w + 40) continue;
      const y = d.y - this.cy - 34;
      ctx.fillStyle = '#fff3a6';
      const flick = Math.floor(t * 3 + d.x) % 2;
      ctx.globalAlpha = 0.1 * k; this.disc(x, y, 26 + flick);
      ctx.globalAlpha = 0.14 * k; this.disc(x, y, 15);
      ctx.globalAlpha = 0.2 * k; this.disc(x, y, 7);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff3a6'; ctx.fillRect(x - 2, y - 2, 4, 5);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 2, 3);
    }
  }

  // ---------- Nivel 3 ----------
  // Nubes de pensamiento: tiemblan y se aclaran mientras ella está encima.
  drawThoughts(g) {
    const ctx = this.ctx;
    g.thoughts.forEach((th, i) => {
      if (th.state === 'off') return;
      const sp = this.thoughtSprites[i];
      const x = th.c0 * TILE - this.cx;
      if (x < -sp.width || x > this.w) return;
      const k = th.t / THOUGHT_HOLD;
      const shake = k > 0.35 ? (Math.floor(g.time * 18) % 2 ? 1 : -1) : 0;
      ctx.globalAlpha = Math.max(0.25, th.inT * (1 - k * 0.6));
      ctx.drawImage(sp, x + shake, th.y - this.cy + Math.round(Math.sin(g.time * 1.4 + i) * 0.6));
      ctx.globalAlpha = 1;
    });
  }

  // La banca del mirador, con la carta encima hasta que ella la abre.
  drawBench(g) {
    const b = this.level.bench;
    if (!b) return;
    const ctx = this.ctx;
    const x = b.x - this.cx, y = b.y - this.cy;
    if (x < -30 || x > this.w + 30) return;
    ctx.fillStyle = '#6e4535';
    ctx.fillRect(x - 12, y - 7, 2, 7); ctx.fillRect(x + 10, y - 7, 2, 7); // patas
    ctx.fillRect(x - 12, y - 17, 2, 9); ctx.fillRect(x + 10, y - 17, 2, 9); // espaldar
    ctx.fillStyle = '#a8744a'; ctx.fillRect(x - 14, y - 9, 28, 3);
    ctx.fillStyle = '#c98f5a'; ctx.fillRect(x - 14, y - 10, 28, 1);
    ctx.fillStyle = '#a8744a'; ctx.fillRect(x - 13, y - 16, 26, 2); ctx.fillRect(x - 13, y - 13, 26, 2);
    if (!(g.ending && g.ending.letter)) {
      const e = this.S.envelope;
      ctx.drawImage(e.c, x - 4, y - 10 - e.h - (Math.floor(g.time * 2) % 2));
    }
  }

  // Su reflejo en el lago: siempre con la carita en paz.
  reflection(g) {
    const lake = this.level.lake;
    const p = g.player;
    if (!lake || g.respawnT > 0) return;
    const col = Math.floor(p.x / TILE);
    if (col < lake[0] || col > lake[1]) return;
    const ctx = this.ctx;
    const wy = this.level.waterY - this.cy;
    const x0 = lake[0] * TILE - this.cx;
    const dock = (this.level.mirror ? this.level.mirror.y : Math.round(p.y)) - this.cy;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, wy + 1, (lake[1] - lake[0] + 1) * TILE, this.h - wy);
    ctx.clip();
    ctx.globalAlpha = 0.6;
    // Parada en el muelle, sus pies quedan en la superficie del agua y la cabeza hacia
    // abajo; si salta, el reflejo se aleja.
    ctx.translate(0, dock + wy + 2);
    ctx.scale(1, -1);
    this.drawHer(g, { face: 5, reflect: true });
    ctx.restore();
    // ondas sobre el reflejo
    ctx.fillStyle = '#d6f1ff';
    ctx.globalAlpha = 0.45;
    for (const dy of [6, 12, 19]) {
      const o = Math.round(Math.sin(g.time * 2 + dy) * 3);
      ctx.fillRect(Math.round(p.x) - this.cx - 7 + o, wy + dy, 14, 1);
    }
    ctx.globalAlpha = 1;
  }

  // Él, lejos, sobre las colinas del fondo: saluda con la mano y no se acerca.
  farHim(g, midY, farY) {
    const spots = this.level.farHim;
    if (!spots) return;
    const ctx = this.ctx;
    const lvl = this.level;
    const S = this.S.him;
    const endCam = g.ending && !g.free;
    const hillTop = (layer, factor, y0, sx) => {
      const off = Math.floor(this.cx * factor) % BG_W;
      return y0 + layer.top((((sx + off) % BG_W) + BG_W) % BG_W);
    };
    for (const s of spots) {
      const d = Math.abs(g.player.x - s.x);
      let alpha = Math.max(0, Math.min(1, (s.range - d) / 70));
      if (s.ending && g.ending) alpha = 1;
      if (alpha <= 0 || (endCam && !s.ending)) continue;
      let sx, top;
      if (endCam) {
        // En el final la cámara baja y las colinas cercanas quedan tapadas por el suelo:
        // él se para en la cima más alta de las colinas lejanas, a la derecha.
        // Cerca de la banca, sin quedar escondido detrás de un árbol.
        let best = Infinity;
        const bx = (lvl.bench ? lvl.bench.x : g.player.x) - this.cx;
        const trees = lvl.decor.filter((dc) => dc.type === 'tree').map((dc) => dc.x - this.cx);
        for (let px = Math.max(10, Math.round(bx + 36)); px <= Math.min(this.w - 10, Math.round(bx + 130)); px++) {
          if (trees.some((tx) => Math.abs(tx - px) < 30)) continue;
          const y = hillTop(this.far, 0.2, farY, px);
          if (y < best) { best = y; sx = px; }
        }
        top = best + 1 - 26;
      } else {
        // Dónde estaría la cámara con ella en s.x; desde ahí se mueve más lento que el suelo.
        const cx0 = Math.max(0, Math.min(lvl.width - this.w, s.x + 22 - this.w / 2));
        sx = Math.round(s.frac * this.w - MID_PARALLAX * (this.cx - cx0));
        top = hillTop(this.mid, MID_PARALLAX, midY, sx) + 1 - 26;
      }
      if (sx < -20 || sx > this.w + 20) continue;
      // Si el suelo lo taparía (pantallas muy bajitas), mejor no dibujarlo a medias.
      const groundY = (lvl.mirror ? lvl.mirror.y : 12 * TILE) - this.cy - (endCam ? TILE : 0);
      if (top + 26 > groundY) continue;
      const x = sx - 8;
      const torso = Math.floor(g.time * 2.5) % 2 ? 'waveA' : 'waveB';
      ctx.globalAlpha = alpha * 0.92;
      ctx.drawImage(S.legs.stand.f, x, top + 20);
      ctx.drawImage(S.torso[torso].f, x, top + 8);
      ctx.drawImage(S.head.f, x, top);
      ctx.drawImage(S.faces.happy.f, x + 4, top + 5);
      ctx.globalAlpha = 1;
    }
  }

  // Niebla delante de todo, a ras del suelo.
  mist(g, gray) {
    if (gray <= 0.02) return;
    const ctx = this.ctx;
    ctx.globalAlpha = gray * 0.32;
    for (let i = 0; i < 5; i++) {
      const s = this.S.clouds[i % 3];
      const P = this.w + s.width;
      const x = ((((i * 137 - this.cx * 1.1 + g.time * (4 + i)) % P) + P) % P) - s.width;
      ctx.drawImage(s, Math.round(x), Math.round(this.h * 0.62 + (i % 3) * 10 - s.height / 2));
    }
    ctx.globalAlpha = 1;
  }

  disc(cx, cy, r, ctx = this.ctx) {
    for (let dy = -r; dy <= r; dy++) {
      const half = Math.floor(Math.sqrt(r * r - dy * dy));
      ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
    }
  }

  tiled(layer, factor, y) {
    const off = Math.floor(this.cx * factor) % BG_W;
    for (let x = -off; x < this.w; x += BG_W) this.ctx.drawImage(layer, x, y);
  }

  spark(x, y, color, big) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    if (big) { ctx.fillRect(x - 2, y, 5, 1); ctx.fillRect(x, y - 2, 1, 5); }
    else { ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3); }
  }

  // Guirnalda de corazones de la zona final
  garland(t) {
    const gl = this.level.garland;
    if (!gl) return;
    const ctx = this.ctx;
    const x1 = gl.x1 - this.cx, x2 = gl.x2 - this.cx;
    if (x2 < -10 || x1 > this.w + 10) return;
    const top = gl.y - 58 - this.cy;
    for (const x of [x1, x2]) {
      for (let y = 0; y < 58; y++) {
        ctx.fillStyle = Math.floor(y / 4) % 2 ? '#ff9ec4' : '#fff7ea';
        ctx.fillRect(x - 1, top + y, 3, 1);
      }
      ctx.drawImage(this.S.hearts[0].c, x - 3, top - 6);
    }
    const n = 13;
    for (let i = 1; i < n; i++) {
      const k = i / n;
      const x = Math.round(x1 + (x2 - x1) * k);
      const sag = Math.round(Math.sin(k * Math.PI) * 16 + Math.sin(t * 2 + i) * 1);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 4, top + 2 + sag, 8, 1);
      const s = i % 2 ? this.S.hearts[i % 3].c : this.S.heartsSmall[i % 3].c;
      ctx.drawImage(s, x - (s.width >> 1), top + 4 + sag);
    }
  }

  // ---------- Ella ----------
  // o.face: otra carita (su reflejo); o.reflect: sin nubecita encima.
  drawHer(g, o = {}) {
    const p = g.player;
    if (g.respawnT > 0) return;
    if (g.invulnT > 0 && Math.floor(g.time * 16) % 2) return;
    const S = this.S.her;
    const t = g.time;
    const mood = g.mood;
    const calm = g.mode === 'tiempo'; // nivel 3: triste al principio, en vez de brava
    const face = o.face ?? mood;
    let torso = 'idle', legs = 'stand', dy = 0, headDy = 0, hop = 0;
    const reacting = p.reactT > 0 && p.onGround;

    if (p.cheer || reacting) {
      const k = p.cheer ? (t * 2.1) % 1 : 1 - p.reactT / REACT_TIME;
      hop = -Math.round(Math.sin(k * Math.PI) * (p.cheer ? 8 : 6));
      torso = 'fall';
      legs = hop < -2 ? 'jump' : 'stand';
    } else if (!p.onGround) {
      if (p.vy < 0) { torso = 'up'; legs = 'jump'; }
      else { torso = 'fall'; legs = 'fall'; }
    } else if (p.landT > 0) {
      legs = 'squat'; dy = 2;
    } else if (Math.abs(p.vx) > 14) {
      const f = Math.floor(p.walkPhase / 7) % 4;
      legs = ['stride', 'passR', 'stride', 'passL'][f];
      torso = f % 2 ? 'idle' : 'swing';
      dy = f % 2 ? -1 : 0;
      if (calm) headDy = mood <= 1 ? 1 : 0; // cabecita gacha mientras está gris
      else if (mood <= 1 && f % 2 === 0) headDy = 1; // pisa fuerte cuando está brava
    } else if (calm) {
      if (mood <= 1) headDy = 1;
      else if (mood >= 3) {
        // Ya encontró su bola de disco: quieta, se pone a bailar.
        const k = Math.floor(t * (mood >= 5 ? 3.4 : 2.6)) % 4;
        torso = ['swing', 'idle', 'swing', 'up'][k];
        legs = k === 3 ? 'tap' : 'stand';
        dy = -(k % 2);
      }
    } else if (mood <= 1) {
      torso = 'crossed';
      legs = mood === 0 && Math.floor(t * 5) % 2 ? 'tap' : 'stand';
    } else if (mood === 2) {
      torso = 'crossed';
      headDy = Math.floor(t * 1.4) % 2;
    } else {
      dy = -(Math.floor(t * (mood >= 4 ? 4 : 2.4)) % 2);
      if (mood >= 5 && Math.floor(t * 2) % 2) torso = 'swing';
    }

    const flip = p.facing < 0;
    const k = flip ? 'f' : 'c';
    const x = Math.round(p.x) - 8 - this.cx;
    const y = Math.round(p.y) - this.cy + hop;
    const ctx = this.ctx;
    ctx.drawImage(S.legs[legs][k], x, y - 5);
    ctx.drawImage(S.torso[torso][k], x, y - 12 + dy);
    const hy = y - 24 + dy + headDy;
    ctx.drawImage(S.head[k], x, hy);
    if (!o.reflect) this.heads.her = { x, y: hy, w: 16, flip };
    ctx.drawImage((calm ? S.facesTiempo : S.faces)[face][k], x + (flip ? 3 : 5), hy + 6);
    if (face <= 3 && (t + 0.3) % 3.4 < 0.13) ctx.drawImage(S.blink[k], x + (flip ? 3 : 5), hy + 6);
    if (!calm && mood <= 1 && (t % 1.3 < (mood === 0 ? 0.85 : 0.4))) {
      ctx.drawImage(this.S.anger.c, x + (flip ? -3 : 12), hy - 3 - (Math.floor(t * 6) % 2));
    }
    // Su nubecita gris, que le llueve encima mientras no tiene casi pedacitos.
    if (calm && !o.reflect && mood <= 1 && g.state === 'playing') {
      ctx.globalAlpha = mood === 0 ? 1 : 0.7;
      ctx.drawImage(this.S.rainCloud.c, x + 4, hy - 7 - (Math.floor(t * 1.5) % 2));
      ctx.globalAlpha = 1;
    }
  }

  // ---------- Él ----------
  drawHim(g) {
    const n = g.npc;
    if (n.hidden) return;
    const t = g.time;
    const dist = Math.abs(g.player.x - n.x);
    const S = n.shadow ? this.S.shadow : this.S.him;
    let torso = 'hold', legs = 'stand', hop = 0, bag = [13, 9 + (Math.floor(t * 2) % 2)];
    let face = n.love ? 'love' : g.mood <= 1 ? 'nervous' : 'happy';

    if (n.state === 'leaving') {
      hop = -Math.round(Math.sin(Math.min(1, n.t / 0.45) * Math.PI) * 10);
      torso = 'cheer'; legs = 'hop'; bag = [10, -4];
    } else if (n.cheerT > 0 || n.love) {
      const k = (t * (n.love ? 2.1 : 3)) % 1;
      hop = -Math.round(Math.sin(k * Math.PI) * (n.love ? 4 : 5));
      if (n.love && g.ending.t < 4.4) { bag = [15, 8]; hop = 0; }
      else { torso = 'cheer'; legs = hop < -1 ? 'hop' : 'stand'; bag = [10, -4]; }
      if (!n.love) face = 'happy';
    } else if (!n.shadow && (g.state === 'title' || (!n.spoken && dist < 190))) {
      torso = Math.floor(t * 5) % 2 ? 'waveA' : 'waveB';
    }

    const flip = n.facing < 0;
    const k = flip ? 'f' : 'c';
    const x = Math.round(n.x) - 8 - this.cx;
    const top = Math.round(n.y) - 26 - this.cy + hop;
    if (x < -40 || x > this.w + 40) return;
    const ctx = this.ctx;
    ctx.drawImage(S.legs[legs][k], x, top + 20);
    ctx.drawImage(S.torso[torso][k], x, top + 8);
    ctx.drawImage(S.head[k], x, top);
    this.heads.him = { x, y: top, w: 16, flip };
    if (!n.shadow) ctx.drawImage(S.faces[face][k], x + 4, top + 5);
    // En el caso de Pipu llega con las manos vacías: se comieron el paquete.
    if (g.mode === 'gomitas') ctx.drawImage(this.S.bag[k], x + (flip ? 16 - bag[0] - 9 : bag[0]), top + bag[1]);
  }

  // ---------- Arya ----------
  drawArya(g) {
    const a = g.arya;
    const S = this.S.arya;
    const t = g.time;
    let frame = 'stand';
    if (a.sit) frame = 'sit';
    else if (a.moving) frame = Math.floor(t * 11) % 2 ? 'run1' : 'run2';
    else if (Math.floor(t * 6) % 2) frame = 'wag';
    const hop = a.hopT > 0 ? -Math.round(Math.abs(Math.sin(a.hopT * 9)) * 5) : 0;
    if (hop < 0) frame = 'run1';
    const flip = a.facing < 0;
    const x = Math.round(a.x) - 9 - this.cx;
    const y = Math.round(a.y) - 13 - this.cy + hop;
    if (x < -30 || x > this.w + 30) return;
    const ctx = this.ctx;
    ctx.drawImage(S[frame][flip ? 'f' : 'c'], x, y);
    this.heads.arya = { x, y, w: 18, flip };
    if (a.guiltyT > 0 || (!this.mod && a.override && a.override.sit)) {
      // gotita de "yo no fui"
      const sx = x + (flip ? 3 : 14), sy = y - 1 + (Math.floor(t * 4) % 3);
      ctx.fillStyle = '#8fd3ff'; ctx.fillRect(sx, sy, 1, 2);
      ctx.fillStyle = '#e6f6ff'; ctx.fillRect(sx, sy, 1, 1);
      if (Math.floor(t * 2) % 2) ctx.drawImage(this.S.note.c, x + (flip ? -4 : 19), y - 4 - (Math.floor(t * 5) % 2));
    }
  }

  // ---------- El caso: escena del crimen, sospechosos y camita ----------
  crimeScene(sc) {
    const ctx = this.ctx;
    const x = sc.x - this.cx, y = sc.y - this.cy;
    if (x < -70 || x > this.w + 70) return;
    const ch = this.S.chalk;
    ctx.drawImage(ch, x - (ch.width >> 1), y - ch.height + 1);
    // cinta amarilla entre dos postes
    for (const px of [x - 30, x + 30]) {
      ctx.fillStyle = '#6e4535'; ctx.fillRect(px - 1, y - 20, 2, 21);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(px - 2, y - 22, 4, 3);
    }
    for (let i = -29; i < 29; i++) {
      const sag = Math.round(Math.sin(((i + 29) / 58) * Math.PI) * 3);
      ctx.fillStyle = Math.floor((i + 30) / 4) % 2 ? '#3b2244' : '#ffd23f';
      ctx.fillRect(x + i, y - 19 + sag, 1, 3);
    }
  }

  drawCase(g) {
    const lvl = this.level;
    if (!lvl.suspects) return;
    const ctx = this.ctx;
    const t = g.time;
    for (const id in g.suspects) {
      const s = g.suspects[id];
      const sp = id === 'chif' && Math.floor(t * 5) % 2 ? this.S.chifWag : this.S[id]; // Chif mueve la colita
      if (!sp || !sp.c) continue;
      const x = Math.round(s.x) - (sp.w >> 1) - this.cx;
      if (x < -30 || x > this.w + 30) continue;
      // En el menú, Chif y el Cariñosito se mecen igual que Pipu.
      const bob = g.bubbles?.[id] ? Math.floor(t * 6) % 2 : lvl.id === 'menu' && id !== 'tiana' ? Math.floor(t * 2.2 + (id === 'chif' ? 0.5 : 0)) % 2 : 0;
      // Dibujados mirando a la derecha; se voltean hacia la detective.
      ctx.drawImage(sp[s.facing < 0 ? 'f' : 'c'], x, Math.round(s.y) - sp.h - this.cy - bob);
    }
    // Notas anónimas
    for (const pp of g.papers || []) {
      const x = pp.x - this.cx, y = pp.y - this.cy;
      if (x < -12 || x > this.w + 12) continue;
      ctx.fillStyle = '#6e4535'; ctx.fillRect(x, y - 8, 1, 9);
      ctx.drawImage(this.S.paper.c, x - 3, y - 15 - (pp.read ? 0 : Math.floor(t * 3) % 2));
      if (!pp.read && Math.floor(t * 2) % 2) this.spark(x + 5, y - 17, '#fff3a6', false);
    }
    // Pipu de pie (escenario del menú)
    if (lvl.pipuSpot) {
      const sp = this.S.pipu.awake;
      ctx.drawImage(sp.c, lvl.pipuSpot.x - 7 - this.cx, lvl.pipuSpot.y - sp.h - this.cy - (Math.floor(t * 2.2) % 2));
    }
    if (!lvl.bed) return;
    // Camita de Arya
    const bx = lvl.bed.x - this.cx, by = lvl.bed.y - this.cy;
    if (bx < -40 || bx > this.w + 40) return;
    const P = g.pipu;
    if (P.state !== 'hidden') {
      const awake = P.state === 'awake';
      const hop = awake ? -Math.round(Math.abs(Math.sin(P.t * 5)) * 7) - 4 : 0;
      const sp = this.S.pipu[awake ? 'awake' : 'sleep'];
      ctx.drawImage(sp.c, bx - 7, by - (awake ? 16 : 13) + hop);
    }
    ctx.fillStyle = '#c2337a'; ctx.fillRect(bx - 16, by - 3, 32, 4);
    ctx.fillStyle = '#ff8fbd'; ctx.fillRect(bx - 17, by - 6, 34, 4);
    ctx.fillStyle = '#ffc2da'; ctx.fillRect(bx - 16, by - 7, 32, 1);
    ctx.fillStyle = '#c2337a'; ctx.fillRect(bx - 18, by - 5, 1, 4); ctx.fillRect(bx + 17, by - 5, 1, 4);
    if (P.state === 'hidden') {
      // el bulto sospechoso bajo la cobija (respira)
      const up = Math.floor(t * 1.3) % 2;
      ctx.fillStyle = '#b9a3e3';
      for (let dy = 0; dy < 9 + up; dy++) {
        const half = Math.round(Math.sqrt(1 - (dy / (9 + up)) ** 2) * 9);
        ctx.fillRect(bx - half, by - 7 - dy, half * 2, 1);
      }
      ctx.fillStyle = '#d6c7f2'; ctx.fillRect(bx - 4, by - 14 - up, 5, 1); ctx.fillRect(bx - 6, by - 12 - up, 2, 1);
    } else if (P.state === 'sleep') {
      ctx.fillStyle = '#b9a3e3'; ctx.fillRect(bx - 12, by - 8, 24, 3);
      ctx.fillStyle = '#d6c7f2'; ctx.fillRect(bx - 12, by - 9, 24, 1);
    }
  }

  // Globito sobre quien todavía no ha sido interrogado: "tócame".
  talkIcons(g) {
    if (g.mode !== 'pipu' || g.state !== 'playing') return;
    const sp = this.S.talk;
    const put = (x, top) => {
      const sx = Math.round(x) - 4 - this.cx;
      if (sx < -12 || sx > this.w + 12) return;
      const near = Math.abs(g.player.x - x) < 70;
      const bounce = Math.floor(g.time * (near ? 6 : 2.5)) % 2;
      this.ctx.drawImage(sp.c, sx, Math.round(top) - 10 - bounce - this.cy);
    };
    for (const id in g.suspects) if (!g.suspects[id].spoken) put(g.suspects[id].x, g.suspects[id].y - (id === 'chif' ? 13 : 17));
    if (g.nico.spoken && !g.nico.asked && !g.npc.hidden) put(g.npc.x, g.npc.y - 27);
  }

  // ---------- La linterna de la detective ----------
  // Oscurece la escena y abre círculos de luz alrededor de ella, de los
  // faroles y de los personajes. Durante la fiesta final se encienden las luces.
  flashlight(g) {
    if (g.ending && g.ending.party) return;
    const d = this.dark.getContext('2d');
    const w = this.w, h = this.h, cx = this.cx, cy = this.cy;
    d.globalCompositeOperation = 'source-over';
    d.globalAlpha = 1;
    d.clearRect(0, 0, w, h);
    // Con la linterna UV la noche se vuelve violeta.
    d.fillStyle = g.uv ? 'rgba(26, 6, 52, 0.72)' : 'rgba(10, 8, 44, 0.66)';
    d.fillRect(0, 0, w, h);
    // Dentro de la casa hay apagón: un poquito más oscuro.
    d.fillStyle = 'rgba(6, 4, 22, 0.3)';
    for (const hs of this.houses) {
      const a = hs.it.x0 - cx, b = hs.it.x1 - cx;
      if (b > 0 && a < w) d.fillRect(a, 0, b - a, h);
    }
    d.globalCompositeOperation = 'destination-out';
    d.fillStyle = '#000';
    const light = (x, y, r) => {
      x = Math.round(x - cx); y = Math.round(y - cy);
      if (x < -r || x > w + r || y < -r || y > h + r) return;
      d.globalAlpha = 0.35; this.disc(x, y, r, d);
      d.globalAlpha = 0.5; this.disc(x, y, Math.round(r * 0.8), d);
      d.globalAlpha = 1; this.disc(x, y, Math.round(r * 0.6), d);
    };
    const p = g.player;
    const lvl = this.level;
    const flick = Math.floor(g.time * 7) % 9 === 0 ? -2 : 0;
    // Haz de ella (lo usa también la capa UV).
    this.beam = { x: p.x + p.facing * 14, y: p.y - 14, r: 60 + flick };
    light(this.beam.x, this.beam.y, this.beam.r);
    if (g.arya) light(g.arya.x, g.arya.y - 7, 22);
    for (const dc of this.lamps) light(dc.x, dc.y - 30, 44);
    for (const id in g.suspects || {}) light(g.suspects[id].x, g.suspects[id].y - 8, 26);
    if (g.npc && !g.npc.hidden && !g.npc.shadow) light(g.npc.x, g.npc.y - 14, 28);
    if (lvl.bed) light(lvl.bed.x, lvl.bed.y - 8, 30);
    for (const c of g.clues || []) if (!c.collected && !c.hidden && !c.uv) light(c.x, c.y, 11);
    for (const pp of g.papers || []) if (!pp.read) light(pp.x, pp.y - 12, 12);
    // Estaciones, puerta y caja fuerte: un halo pequeño para encontrarlas.
    for (const st of lvl.stations || []) light(st.x, st.y - 12, 18);
    if (lvl.door) light(lvl.door.col * TILE + 8, ((lvl.door.r0 + lvl.door.r1 + 1) * TILE) / 2, 22);
    this.ctx.drawImage(this.dark, 0, 0);
    if (g.uv) this.uvLayer(g);
    // Los ojos de la sombra brillan en la oscuridad.
    const n = g.npc;
    if (n && !n.hidden && n.shadow && Math.floor(g.time * 0.9 + 0.2) % 4 !== 3) {
      const hop = n.state === 'leaving' ? -Math.round(Math.sin(Math.min(1, n.t / 0.45) * Math.PI) * 10) : 0;
      const x = Math.round(n.x) - 8 - cx, y = Math.round(n.y) - 26 - cy + hop + 6;
      const o = n.facing < 0 ? 0 : 1;
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillRect(x + 4 + o, y, 2, 2);
      this.ctx.fillRect(x + 9 + o, y, 2, 2);
    }
  }

  // ---------- Nivel 2 ampliado ----------
  // La casa (pre-dibujada) y sus muebles, detrás del mundo.
  drawHouses() {
    const ctx = this.ctx;
    for (const hs of this.houses) {
      const x = hs.x0 - this.cx;
      if (x > this.w || x + hs.c.width < 0) continue;
      ctx.drawImage(hs.c, x, -this.cy);
    }
    for (const f of this.furn) {
      const x = f.x - this.cx;
      if (x < -40 || x > this.w + 40) continue;
      ctx.drawImage(f.sp[f.flip ? 'f' : 'c'], x - (f.sp.w >> 1), f.bottom - f.sp.h - this.cy);
    }
  }

  // Ventana más cercana a una estación (para la huella de la ventana).
  windowNear(st) {
    const win = this.S.furniture.window;
    return this.furn.find((f) => f.sp === win && Math.abs(f.x - st.x) < 48);
  }

  // Puerta de la casa, caja fuerte y huellas ya reveladas.
  drawHouseBits(g) {
    const lvl = this.level;
    const ctx = this.ctx;
    const solved = g.case?.solved || {};
    if (lvl.door && this.doorSp) {
      const x = lvl.door.col * TILE - this.cx;
      if (x > -20 && x < this.w + 20) ctx.drawImage(this.doorSp[solved.door ? 'open' : 'closed'].c, x, lvl.door.r0 * TILE - this.cy);
    }
    const stations = lvl.stations || [];
    for (const st of stations) {
      const x = Math.round(st.x) - this.cx;
      if (x < -30 || x > this.w + 30) continue;
      const y = Math.round(st.y) - this.cy;
      if (st.type === 'safe') {
        const sp = this.S.safe[solved.safe ? 'open' : 'closed'];
        ctx.drawImage(sp.c, x - 14, y - sp.h);
      }
    }
    for (const st of stations) {
      if (st.type !== 'print') continue;
      const surf = st.surface || (st.id === 'print-caja' ? 'caja' : 'ventana');
      if (!solved.prints?.[surf]) continue;
      let px = Math.round(st.x), py = Math.round(st.y) - 14;
      if (surf === 'ventana') {
        const win = this.windowNear(st);
        if (win) { px = win.x + 4; py = win.bottom - 12; }
      } else {
        const safe = stations.find((s) => s.type === 'safe' && Math.abs(s.x - st.x) <= 64);
        if (safe) { px = Math.round(safe.x) + 6; py = Math.round(safe.y) - 15; }
      }
      const sp = this.S.clues[surf === 'caja' ? 'huella-aleta' : 'huella-cocker'];
      const x = px - this.cx;
      if (x < -20 || x > this.w + 20) continue;
      ctx.globalAlpha = 0.85;
      ctx.drawImage(sp.c, x - (sp.w >> 1), py - this.cy - (sp.h >> 1));
      ctx.globalAlpha = 1;
    }
  }

  // Placas amarillas numeradas donde estaba cada evidencia ya embalada.
  drawPlacas(g) {
    const ctx = this.ctx;
    for (const c of g.clues || []) {
      if (!c.collected || c.placa == null) continue;
      const x = Math.round(c.x) - this.cx;
      if (x < -12 || x > this.w + 12) continue;
      const sp = this.S.placas[c.placa] || this.S.placas[0];
      const base = Math.round(c.ground ?? c.y + 8);
      ctx.drawImage(sp.c, x - (sp.w >> 1), base - sp.h - this.cy);
    }
  }

  drawPuddles(t) {
    if (!this.puddles.length) return;
    const ctx = this.ctx;
    for (const p of this.puddles) {
      const x = p.x - this.cx;
      if (x < -12 || x > this.w + 12) continue;
      const y = p.y - this.cy;
      ctx.fillStyle = '#6f8fe0'; ctx.fillRect(x, y, p.w, 2);
      ctx.fillStyle = '#c9d6ff'; ctx.fillRect(x + 1, y, 2, 1);
      const k = ((t * 0.9 + p.ph) % 1.5) / 1.5; // ondita que se abre
      const rw = Math.round(1 + k * (p.w / 2 + 2));
      ctx.globalAlpha = (1 - k) * 0.7;
      ctx.fillStyle = '#e6eeff'; ctx.fillRect(Math.round(x + p.w / 2 - rw), y - 1, rw * 2, 1);
      ctx.globalAlpha = 1;
    }
  }

  // Gotas diagonales, solo en la parte de la pantalla que cae en la zona de lluvia.
  drawRain(t) {
    const rn = this.level.rain;
    if (!rn) return;
    const a = Math.max(0, rn.x0 - this.cx), b = Math.min(this.w, rn.x1 - this.cx);
    if (b <= a) return;
    const ctx = this.ctx;
    const P = this.w + 60, Q = this.h + 30;
    ctx.fillStyle = '#b9cdf5';
    ctx.globalAlpha = 0.55;
    for (const d of this.rainDrops) {
      const fall = t * d.v;
      const y = Math.round(((d.by * Q + fall) % Q) - 15);
      const x = Math.round(((((d.bx * P - this.cx - fall * 0.3) % P) + P) % P) - 30);
      if (x < a || x >= b) continue;
      ctx.fillRect(x, y, 1, 2);
      ctx.fillRect(x - 1, y + 2, 1, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Relámpago muy suave: un solo pulso lento y tenue cada 13 s (sin parpadeos).
  lightning(t) {
    const rn = this.level.rain;
    if (!rn || !this.night) return;
    if (rn.x1 - this.cx < 0 || rn.x0 - this.cx > this.w) return;
    const ph = t % 13;
    if (ph > 1.4) return;
    const ctx = this.ctx;
    ctx.globalAlpha = 0.06 * Math.sin((ph / 1.4) * Math.PI);
    ctx.fillStyle = '#dfe6ff';
    ctx.fillRect(0, 0, this.w, this.h);
    ctx.globalAlpha = 1;
  }

  // Linterna UV: haz violeta, marcas fluorescentes, evidencias UV y la tinta invisible.
  uvLayer(g) {
    const ctx = this.ctx;
    const b = this.beam;
    const cx = this.cx, cy = this.cy, t = g.time;
    const lvl = this.level;
    ctx.fillStyle = '#b06cff';
    ctx.globalAlpha = 0.1; this.disc(Math.round(b.x - cx), Math.round(b.y - cy), b.r);
    ctx.globalAlpha = 0.1; this.disc(Math.round(b.x - cx), Math.round(b.y - cy), Math.round(b.r * 0.6));
    ctx.globalAlpha = 1;
    // 1 dentro del haz, 0 afuera, con un borde suave.
    const inBeam = (x, y) => Math.max(0, Math.min(1, (b.r + 6 - Math.hypot(x - b.x, y - b.y)) / 18));
    const rn = lvl.rain;
    const rainA = Math.max(0.35, 1 - (g.rainT || 0) / 40); // la lluvia va lavando las marcas
    const gl = this.S.glow;
    for (const m of lvl.uvMarks || []) {
      let a = inBeam(m.x, m.y);
      if (a <= 0) continue;
      if (rn && m.x >= rn.x0 && m.x <= rn.x1) a *= rainA;
      // dir: 'right' (por defecto), 'left', 'up', 'down' (o un número negativo = izquierda)
      const U = this.S.uvMarks;
      const dir = m.dir;
      const sp = m.type === 'arrow' && dir === 'up' ? U.arrowUp : m.type === 'arrow' && dir === 'down' ? U.arrowDown : U[m.type] || U.paw;
      const flipped = dir === 'left' || dir < 0 || m.flip;
      // y es el suelo donde está pintada la marca: se apoya encima.
      const x = Math.round(m.x) - cx, y = Math.round(m.y) - cy - 1;
      ctx.globalAlpha = a * 0.22; ctx.drawImage(gl[0], x - (gl[0].width >> 1), y - (sp.h >> 1) - (gl[0].height >> 1));
      ctx.globalAlpha = a; ctx.drawImage(sp[flipped ? 'f' : 'c'], x - (sp.w >> 1), y - sp.h);
    }
    (g.clues || []).forEach((c, i) => {
      if (!c.uv || c.collected || c.hidden) return;
      const a = inBeam(c.x, c.y);
      if (a <= 0) return;
      const sp = this.S.clues[c.kind] || this.S.clues.migas;
      const x = Math.round(c.x) - cx, y = Math.round(c.y + Math.sin(t * 2.6 + i) * 1) - cy;
      const gw = gl[Math.floor(t * 3 + i) % 2];
      ctx.globalAlpha = a * 0.45; ctx.drawImage(gw, x - (gw.width >> 1), y - (gw.height >> 1));
      ctx.globalAlpha = a; ctx.drawImage(sp.c, x - (sp.w >> 1), y - (sp.h >> 1));
      for (let k = 0; k < 3; k++) {
        if (Math.floor(t * 6 + k) % 3 === 0) continue;
        const an = t * 2.2 + (k * Math.PI * 2) / 3 + i;
        this.spark(Math.round(x + Math.cos(an) * 11), Math.round(y + Math.sin(an) * 9), '#e9c6ff', k === 0);
      }
      ctx.globalAlpha = 1;
    });
    for (const pp of g.papers || []) {
      if (pp.note !== 2) continue;
      const x = pp.x - cx;
      if (x < -16 || x > this.w + 16) continue;
      const py = pp.y - cy - 15 - (pp.read ? 0 : Math.floor(t * 3) % 2);
      ctx.globalAlpha = 0.3 + 0.15 * Math.sin(t * 3);
      ctx.drawImage(gl[1], x - (gl[1].width >> 1), py + 4 - (gl[1].height >> 1));
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#d68bff';
      ctx.fillRect(x - 2, py + 1, 5, 1); ctx.fillRect(x - 2, py + 3, 4, 1); ctx.fillRect(x - 2, py + 5, 5, 1);
      if (Math.floor(t * 2) % 2) this.spark(x + 5, py - 2, '#e9c6ff', false);
    }
  }

  stationTop(st) {
    const lvl = this.level;
    if (st.type === 'door' && lvl.door) return lvl.door.r0 * TILE - 2;
    if (st.type === 'safe') return st.y - 22;
    if (st.type === 'print' && (st.surface === 'ventana' || st.id === 'print-ventana')) {
      const win = this.windowNear(st);
      if (win) return win.bottom - win.sp.h - 2;
    }
    return st.y - 20;
  }

  // Lupa que rebota sobre la estación cercana; brillito en las que faltan.
  stationIcons(g) {
    const sts = this.level.stations;
    if (!sts || !sts.length) return;
    const ctx = this.ctx;
    const solved = g.case?.solved || {};
    for (const st of sts) {
      const x = Math.round(st.x) - this.cx;
      if (x < -20 || x > this.w + 20) continue;
      const top = Math.round(this.stationTop(st)) - this.cy;
      if (st.id === g.nearStation) {
        const bounce = Math.round(Math.abs(Math.sin(g.time * 4)) * 3);
        ctx.drawImage(this.S.lupa.c, x - 4, top - 11 - bounce);
      } else if (!STATION_DONE[st.id]?.(solved) && Math.abs(g.player.x - st.x) < 140 && Math.floor(g.time * 1.6 + st.x) % 3 === 0) {
        this.spark(x, top - 4, '#fff3a6', false);
      }
    }
  }

  // ---------- Partículas ----------
  drawParticles(g) {
    const ctx = this.ctx;
    for (const p of g.particles) {
      const x = Math.round(p.x) - this.cx, y = Math.round(p.y) - this.cy;
      if (x < -8 || x > this.w + 8 || y < -8 || y > this.h + 8) continue;
      const k = p.life / p.max;
      if (p.type === 'heart') {
        if (k < 0.25 && Math.floor(g.time * 20) % 2) continue;
        const s = (p.small ? this.S.heartsSmall : this.S.hearts)[p.variant || 0];
        ctx.drawImage(s.c, x - (s.w >> 1), y - (s.h >> 1));
      } else if (p.type === 'spark') {
        if (k < 0.3 && Math.floor(g.time * 24) % 2) continue;
        this.spark(x, y, p.color || '#ffffff', k > 0.6);
      } else if (p.type === 'zzz' || p.type === 'note') {
        if (k < 0.25 && Math.floor(g.time * 16) % 2) continue;
        ctx.drawImage(this.S[p.type].c, x - 1, y - 1);
      } else if (p.type === 'drop') {
        ctx.fillStyle = '#9fc4ef';
        ctx.fillRect(x, y, 1, 2);
      } else if (p.type === 'splash') {
        ctx.fillStyle = k > 0.5 ? '#d6f1ff' : '#a5dcff';
        ctx.fillRect(x, y, 2, 2);
      } else {
        // polvo, humo y vapor: bolitas que se encogen
        const r = p.type === 'dust' ? (k > 0.5 ? 2 : 1) : k > 0.66 ? 3 : k > 0.33 ? 2 : 1;
        ctx.fillStyle = p.type === 'steam' ? '#ffffff' : p.type === 'puff' ? '#fff7ea' : '#f3e4d4';
        ctx.fillRect(x - r + 1, y - r, r * 2 - 1, r * 2 + 1);
        ctx.fillRect(x - r, y - r + 1, r * 2 + 1, r * 2 - 1);
      }
    }
  }
}
