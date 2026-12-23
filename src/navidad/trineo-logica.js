// Nivel 4 · El trineo de Arya. Reglas del vuelo (ganchos: ver index.js).
// Todo lo del nivel vive en g.tr. El mundo no tiene fin: cada «tramo de entrega»
// (leg) pone por delante una casa, estrellitas y estorbos. Si el regalo no cae,
// quien lo espera corre a un tejado de más adelante, así que nunca se bloquea.

import { hash2 } from '../level.js';
import { HOUSES, STARS_PER_LEG } from '../levels/trineo.js';

export const SLOT = 96; // ancho de cada lote (una casa por lote)
export const TOP = 40, LOW = 126; // hasta dónde sube y baja el trineo (sus patines)
export const ROOF = 164; // altura del tejado de las casas con regalo
export const CHIMNEY = { dx: 16, y: 144 }; // boca de la chimenea respecto al centro de la casa
export const TERRACE = 156; // el último tejado
export const BASE_SPEED = 105;
const GIFT = { k: 0.55, vy: 10, g: 320 }; // el regalo sale con parte de la velocidad del trineo
const HELP_AFTER = 3; // intentos fallidos antes de que Arya ayude
const MOODS = [3, 3, 4, 4, 5, 5]; // tejados, tormenta, aurora
const ENTER = 230; // desde qué distancia se anuncia la casa
const FIREWORKS = ['#ff4d6d', '#ffd60a', '#52d273', '#8fd3ff', '#b06cff'];

const T = (g) => g.config.texts.trineo;
export const zoneAt = (tr, x) => (x >= tr.zones[3] ? 3 : x >= tr.zones[2] ? 2 : x >= tr.zones[1] ? 1 : 0);
export const chimneyX = (home) => home.x + CHIMNEY.dx;

export function reset(g) {
  g.mood = MOODS[0];
  g.tr = {
    speed: BASE_SPEED, vy: 0, tilt: 0, slowT: 0, turboT: 0, joyT: 0, dropCd: 0,
    zones: [0, Infinity, Infinity, Infinity], // dónde empieza cada tramo del cielo
    storm: 0, aurora: 0, gust: 0,
    homes: [], home: null, attempt: 0, final: null,
    gifts: [], obs: [], rings: [], said: {}, clouds: 0,
    sled: { x: g.player.x, y: g.player.y }, riding: true, him: false,
    fwT: 0, bellT: 2,
  };
  // Tocar (o hacer clic en) el cielo también suelta el regalo.
  g.tapAt = () => action(g);
  if (g.state === 'title') newLeg(g);
}

// Pone por delante la siguiente casa con sus estrellitas y sus estorbos.
function newLeg(g) {
  const tr = g.tr;
  const i = g.count; // 0..4 entregas; 5 = el último tejado
  const x0 = g.player.x;
  const dist = tr.attempt ? 640 : i === 0 ? 900 : 1250;
  const slot = Math.ceil((x0 + dist) / SLOT);
  const x = slot * SLOT + SLOT / 2;
  if (i === HOUSES.length) {
    tr.final = { x, y: TERRACE, slot };
    tr.home = null;
    tr.zones[3] = x - SLOT * 3.5;
    Object.assign(g.npc, { hidden: false, x: x + 40, y: TERRACE, facing: -1, spoken: false });
  } else {
    tr.home = { kind: HOUSES[i], slot, x, y: ROOF, done: false, left: false, t: 0 };
    tr.homes.push(tr.home);
  }
  if (!tr.attempt && (i === 2 || i === 4)) tr.zones[i / 2] = x0 + 440;

  // Estrellitas: las de este tramo que falten, en ondas.
  const from = x0 + (tr.attempt ? 340 : 330), to = x - 130;
  const stars = g.hearts.slice(i * STARS_PER_LEG, (i + 1) * STARS_PER_LEG);
  stars.forEach((s, k) => {
    if (s.collected) return;
    const group = Math.floor(k / 5), f = (k % 5) / 4;
    const mid = from + (to - from) * (group ? 0.74 : 0.22);
    s.x = mid + (f - 0.5) * Math.min(130, (to - from) * 0.42);
    s.y = 76 + (hash2(i, group + 7) - 0.5) * 36 + Math.sin(f * Math.PI) * (group ? 22 : -22);
  });

  // Estorbos: nubes, cometas (solo sobre los tejados) y aros (en la aurora).
  const n = i === 2 || i === 3 ? 4 : 3;
  for (let k = 0; k < (tr.attempt ? 1 : n); k++) {
    const ox = from + (to - 90 - from) * ((k + 0.5) / n);
    const oy = 58 + hash2(i * 7 + k, tr.attempt + 3) * 62;
    if (i >= 4 && k % 2 === 0) tr.rings.push({ x: ox, y: 62 + hash2(k, i) * 40, hit: false });
    else tr.obs.push({ type: i < 2 && k === 1 ? 'cometa' : 'nube', x: ox, y: oy, v: k, hit: false });
  }
}

// ---------- Volar ----------
export function play(g, dt, input) {
  const tr = g.tr, pl = g.player;
  if (g.free && !tr.him) { // «dar una vuelta juntos»: despegan otra vez
    Object.assign(tr, { him: true, riding: true, speed: 30, vy: 0, home: null, attempt: 0 });
    Object.assign(tr.zones, { 1: Infinity, 2: pl.x + 480, 3: Infinity });
    g.npc.hidden = true;
    pl.x = tr.sled.x;
    pl.y = tr.sled.y;
    tr.takeoff = 1.2;
    g.say('him', T(g).freeHim, 3);
  }
  tr.slowT = Math.max(0, tr.slowT - dt);
  tr.turboT = Math.max(0, tr.turboT - dt);
  tr.joyT = Math.max(0, tr.joyT - dt);
  tr.dropCd = Math.max(0, tr.dropCd - dt);
  tr.takeoff = Math.max(0, (tr.takeoff || 0) - dt);

  let want = input.right ? 150 : input.left ? 62 : BASE_SPEED;
  if (tr.turboT > 0) want = 215;
  if (tr.slowT > 0) want *= 0.45;
  if (tr.joyT > 0) want = Math.min(want, 48); // más despacio, para ver la reacción
  tr.speed += (want - tr.speed) * (1 - Math.exp(-dt * 3.2));

  const up = input.jump || tr.takeoff > 0;
  tr.vy += (up ? -330 : 230) * dt;
  // Rachas de la tormenta: empujan hacia arriba y hacia abajo.
  tr.gust = Math.sin(g.time * 1.3) * Math.sin(g.time * 0.47 + 1) * tr.storm;
  tr.vy += tr.gust * 90 * dt;
  tr.vy = Math.max(-92, Math.min(80, tr.vy));
  pl.y += tr.vy * dt;
  if (pl.y < TOP) { pl.y = TOP; tr.vy = Math.max(0, tr.vy); }
  // Abajo planea: nunca toca los tejados.
  if (pl.y > LOW && !tr.takeoff) { pl.y += (LOW - pl.y) * Math.min(1, dt * 8); tr.vy = Math.min(0, tr.vy); }
  pl.x += tr.speed * dt;
  Object.assign(pl, { vx: tr.speed, vy: 0, facing: 1, onGround: false });
  tr.tilt += (Math.max(-1, Math.min(1, tr.vy / 80)) - tr.tilt) * Math.min(1, dt * 7);
  tr.sled.x = pl.x;
  tr.sled.y = pl.y;
}

// Dónde caería un regalo soltado ahora mismo, a la altura de la chimenea.
export function landing(g) {
  const h = Math.max(1, CHIMNEY.y - (g.player.y - 4));
  const t = (-GIFT.vy + Math.sqrt(GIFT.vy ** 2 + 2 * GIFT.g * h)) / GIFT.g;
  return g.player.x - 8 + g.tr.speed * GIFT.k * t;
}
export function giftPath(g, t) {
  return { x: g.player.x - 8 + g.tr.speed * GIFT.k * t, y: g.player.y - 4 + GIFT.vy * t + (GIFT.g * t * t) / 2 };
}

export function action(g) {
  const tr = g.tr;
  if (g.state !== 'playing' || tr.dropCd > 0 || g.free || tr.final) return false;
  drop(g, false);
  return true;
}
export function actionLabel(g) {
  const h = g.tr.home;
  return h && !h.done && g.state === 'playing' && !g.free && h.x - g.player.x < ENTER && g.player.x < h.x + 40 ? T(g).action : '';
}

function drop(g, guided) {
  const tr = g.tr;
  tr.dropCd = 0.4;
  tr.gifts.push({ x: g.player.x - 8, y: g.player.y - 4, vx: tr.speed * GIFT.k, vy: GIFT.vy, color: g.count, guided, t: 0 });
  g.emit('tr-soltar');
}

function updateGifts(g, dt) {
  const tr = g.tr, h = tr.home;
  const reach = 13 + Math.min(2, tr.attempt) * 5; // cada intento perdona un poco más
  for (let i = tr.gifts.length - 1; i >= 0; i--) {
    const p = tr.gifts[i];
    const y0 = p.y;
    p.t += dt;
    p.vy += GIFT.g * dt;
    p.y += p.vy * dt;
    p.x += p.vx * dt;
    if (h && !h.done) {
      const cx = chimneyX(h);
      // Un empujoncito hacia la chimenea si ya iba casi bien.
      if (p.guided) p.x += (cx - p.x) * Math.min(1, dt * 9);
      else if (Math.abs(p.x - cx) < reach + 9 && p.y > CHIMNEY.y - 46) p.x += Math.sign(cx - p.x) * Math.min(Math.abs(cx - p.x), 34 * dt);
      if (y0 <= CHIMNEY.y && p.y >= CHIMNEY.y && Math.abs(p.x - cx) <= (p.guided ? 60 : reach)) {
        tr.gifts.splice(i, 1);
        deliver(g, h);
        continue;
      }
    }
    if (p.y > ROOF + 6) {
      g.burst('puff', p.x, p.y, 7, { speed: 32, up: 14 });
      g.emit('tr-puf');
      tr.gifts.splice(i, 1);
    }
  }
}

function deliver(g, h) {
  h.done = true;
  h.t = 0;
  const gm = g.gomitas[g.count];
  gm.x = chimneyX(h);
  gm.y = CHIMNEY.y - 4;
  g.emit('tr-entrega');
  g.collectGomita(gm); // → collect()
}

export function collect(g, gm) {
  const tr = g.tr;
  g.mood = MOODS[g.count];
  g.burst('heart', gm.x, gm.y - 8, 8, { speed: 50, up: 60 });
  g.say(gm.kind, T(g).thanks[gm.kind], 3.6);
  tr.attempt = 0;
  tr.joyT = 1.9;
  tr.turboT = 0;
  tr.missFrom = null;
  tr.gifts.length = 0;
  newLeg(g);
}

export function check(g) {
  // Las estrellitas se atrapan con todo el trineo.
  const pl = g.player;
  for (const s of g.hearts) {
    if (s.collected || Math.abs(pl.x + 8 - s.x) > 30 || Math.abs(pl.y - 10 - s.y) > 17) continue;
    s.collected = true;
    g.heartCount++;
    g.burst('spark', s.x, s.y, 5, { color: '#fff3a6', speed: 50 });
    g.emit('heart', { hearts: g.heartCount });
  }
  const f = g.tr.final;
  if (f && !g.ending && pl.x > f.x - 230) startEnding(g);
}

export function update(g, dt) {
  const tr = g.tr, pl = g.player, tx = T(g);
  updateGifts(g, dt);

  // Al entrar a cada tramo se anuncia.
  const z = zoneAt(tr, pl.x);
  if ((z === 1 || z === 2) && !tr.said[`z${z}`] && !g.free) {
    tr.said[`z${z}`] = true;
    g.emit('tr-tramo', { toast: tx.zones[z] });
  }

  const h = tr.home;
  if (h) {
    h.t += dt;
    if (!h.done && !tr.said[h.kind] && h.x - pl.x < ENTER) {
      tr.said[h.kind] = true;
      g.say('her', tx.spot[h.kind], 3);
    }
    // Tras varios intentos, Arya se encarga.
    if (!h.done && tr.attempt >= HELP_AFTER && !h.helped && landing(g) > chimneyX(h) - 12) {
      h.helped = true;
      g.say('arya', tx.aryaHelp, 2.8);
      drop(g, true);
    }
    // Se pasó: quien espera corre a un tejado de más adelante.
    if (!h.done && pl.x > h.x + 56 && !tr.gifts.length) {
      h.left = true;
      g.burst('puff', h.x - 16, h.y - 8, 9, { speed: 40 });
      tr.attempt++;
      newLeg(g);
      const again = tr.home;
      g.say(again.kind, tx.miss[again.kind], 3);
      tr.missFrom = { x: h.x, t: 3 };
      g.emit('tr-fallo');
    }
  } else if (tr.final && !tr.said.last && g.count === g.total && tr.final.x - pl.x < 900) {
    tr.said.last = true;
    g.say('her', tx.last, 3.6);
  }
  if (tr.missFrom && (tr.missFrom.t -= dt) <= 0) tr.missFrom = null;
  if (g.free && !tr.said.free && tr.sled.y < 110) {
    tr.said.free = true;
    g.say('her', tx.freeHer, 3);
  }

  // Nubes y cometas: solo frenan. Aros: turbo.
  for (const o of tr.obs) {
    if (o.hit || Math.abs(pl.x + 14 - o.x) > (o.type === 'nube' ? 34 : 26) || Math.abs(pl.y - 9 - o.y) > (o.type === 'nube' ? 15 : 13)) continue;
    o.hit = true;
    tr.slowT = 0.9;
    tr.turboT = 0;
    g.burst('puff', o.x, o.y, 12, { speed: 55 });
    if (o.type === 'cometa') g.say('her', tx.kite, 2.4);
    else g.say('her', tx.cloud[tr.clouds++ % tx.cloud.length], 2.2);
    g.emit('tr-nube');
  }
  for (const r of tr.rings) {
    if (r.hit || Math.abs(pl.x + 30 - r.x) > 12 || Math.abs(pl.y - 8 - r.y) > 22) continue;
    r.hit = true;
    tr.turboT = 0.9;
    g.burst('spark', r.x, r.y, 18, { color: '#8fffd2', speed: 100 });
    g.emit('tr-turbo');
  }
  const past = (o) => o.x > pl.x - 400;
  tr.obs = tr.obs.filter(past);
  tr.rings = tr.rings.filter(past);
  tr.homes = tr.homes.filter((o) => o === tr.home || o.x > pl.x - 500);

  tr.bellT -= dt;
  if (tr.bellT <= 0) { tr.bellT = 5.5; g.emit('tr-cascabel'); }
}

export function always(g, dt) {
  const tr = g.tr;
  const z = zoneAt(tr, g.player.x);
  const k = 1 - Math.exp(-dt * 0.9);
  tr.storm += ((z === 1 ? 1 : 0) - tr.storm) * k;
  tr.aurora += ((z >= 2 || g.free ? 1 : 0) - tr.aurora) * k;
}

// ---------- Final: el último tejado ----------
function startEnding(g) {
  const tr = g.tr;
  g.ending = { t: 0, phase: 0, done: {}, x0: g.player.x, y0: g.player.y };
  g.state = 'ending';
  tr.gifts.length = 0;
  g.bubbles = {};
  g.emit('endingStart');
}

export function ending(g, dt) {
  const e = g.ending, tr = g.tr, pl = g.player, f = tr.final, tx = T(g);
  if (!e || !f) return;
  e.t += dt;
  const sledX = f.x - 66;
  if (e.phase === 0) { // aterrizan solos
    const k = Math.min(1, e.t / 2.8);
    const s = 1 - (1 - k) ** 2;
    pl.x = e.x0 + (sledX - e.x0) * s;
    pl.y = e.y0 + (TERRACE - e.y0) * (k * k * (3 - 2 * k));
    tr.speed = 100 * (1 - k);
    tr.tilt = Math.sin(k * Math.PI) * 0.5;
    Object.assign(tr.sled, { x: pl.x, y: pl.y });
    if (k >= 1) {
      Object.assign(e, { phase: 1, t: 0 });
      tr.riding = false;
      pl.reset(sledX, TERRACE);
      g.dust(sledX + 20, TERRACE, 10);
      g.emit('land');
    }
    return;
  }
  // Ella se baja y camina hasta él.
  const target = f.x + 14;
  if (e.phase === 1) {
    pl.x = Math.min(target, pl.x + 55 * dt);
    pl.vx = 55;
    pl.walkPhase += 55 * dt;
    if (pl.x >= target) { pl.vx = 0; Object.assign(e, { phase: 2, t: 0 }); }
    return;
  }
  const at = (t, key, fn) => { if (e.t >= t && !e.done[key]) { e.done[key] = true; fn(); } };
  at(0.3, 'a', () => { e.gift = true; g.say('her', tx.endHer1, 2.8); });
  at(3.3, 'b', () => g.say('him', tx.endHim1, 2.8));
  at(6.3, 'c', () => g.say('her', tx.endHer2, 2.6));
  at(9, 'open', () => {
    e.open = true;
    pl.cheer = true;
    const x = (pl.x + g.npc.x) / 2;
    g.burst('heart', x, pl.y - 26, 18, { speed: 85, up: 80 });
    g.burst('spark', x, pl.y - 26, 24, { color: '#fff3a6', speed: 120 });
    g.emit('bigText');
  });
  at(11.4, 'd', () => { pl.cheer = false; g.say('him', tx.endHim2, 3); });
  at(14.6, 'letter', () => { e.letter = true; g.emit('letter'); });
  if (e.open) {
    tr.fwT -= dt;
    if (tr.fwT <= 0) {
      tr.fwT = 0.75;
      const x = g.cam.x + (0.1 + Math.random() * 0.8) * g.view.w, y = g.cam.y + (0.1 + Math.random() * 0.3) * g.view.h;
      const c = FIREWORKS[(Math.random() * FIREWORKS.length) | 0];
      g.burst('spark', x, y, 20, { color: c, speed: 95 });
      g.burst('spark', x, y, 10, { color: '#ffffff', speed: 50 });
      if (g.state === 'ending') g.emit('tr-fuegos');
    }
  }
}

// ---------- Acompañantes, cámara y globos ----------
export function arya(g, dt) {
  const a = g.arya, tr = g.tr;
  const run = tr.riding && !(g.ending && !g.free && g.ending.phase > 0);
  a.hopT = 0;
  a.x = tr.sled.x + 47;
  a.y = tr.sled.y + (run ? Math.round(tr.tilt * 5 + Math.sin(g.time * 9) * 1.2) - 2 : 0);
  Object.assign(a, { facing: 1, moving: run, sit: !run, air: false, override: null });
  return true;
}

export function fx(g, dt) {
  const tr = g.tr;
  if (!tr.riding) return;
  g.fxT -= dt;
  if (g.fxT > 0) return;
  g.fxT = tr.turboT > 0 ? 0.03 : 0.09;
  g.spawn({ type: 'spark', x: tr.sled.x - 20, y: tr.sled.y - Math.random() * 6, vx: -20, vy: 8 + Math.random() * 14, life: 0.55, g: 0, color: Math.random() < 0.5 ? '#fff3a6' : '#ffffff' });
}

export function camera(g) {
  const { w, h } = g.view, tr = g.tr;
  if (g.ending && !g.free) return { x: tr.final.x - w / 2, y: TERRACE - h * 0.55 };
  // Tras una entrega se corre un poco para que se vea a quien la recibió.
  return { x: tr.sled.x - w * (tr.joyT > 0 ? 0.5 : 0.27) + tr.speed * 0.2, y: tr.sled.y - h * 0.42 };
}

export function speaker(g, who) {
  const tr = g.tr, s = tr.sled;
  if (who === 'her') return tr.riding ? { x: s.x - 2, y: s.y - 34 } : null;
  if (who === 'arya' && (!tr.home || tr.home.kind !== 'arya' || !g.bubbles.arya || g.bubbles.arya.text === T(g).aryaHelp)) return { x: g.arya.x, y: g.arya.y - 20 };
  if (who === 'him') return tr.him ? { x: s.x - 14, y: s.y - 38 } : null;
  if (!HOUSES.includes(who)) return null;
  // Quien se quedó sin regalo habla desde donde estaba, no desde el próximo tejado.
  const seen = (x) => Math.max(x, g.cam.x + 24); // si ya quedó atrás, el globo espera en el borde
  if (tr.missFrom) return { x: seen(tr.missFrom.x - 16), y: ROOF - 24 };
  const done = tr.homes.filter((h) => h.kind === who && h.done)[0];
  return { x: seen((done || tr.home || { x: -999 }).x - 16), y: ROOF - 24 };
}
