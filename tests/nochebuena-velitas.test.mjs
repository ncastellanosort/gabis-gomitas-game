// Nivel 5: todas las velitas se alcanzan, y sin luz las guirnaldas no dejan pasar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Player } from '../src/player.js';
import { snap, search } from './solver.mjs';
import { lvl, NORMAL, HIELO, enHielo, guirnaldas, vela } from './nochebuena-ruta.mjs';

test('nivel 5: todas las velitas se alcanzan desde el suelo o el tejado más cercano', () => {
  guirnaldas(0, 1, 2, 3);
  const p = new Player(lvl, NORMAL);
  lvl.hearts.forEach((v, i) => {
    // Desde una superficie firme cercana, sin aparecer sobre la propia plataforma.
    let ok = false;
    for (const d of [-3, 3, -5, 5, -7, 7]) {
      const c = Math.floor(v.x / 16) + d;
      let r = 0;
      while (r < 15 && lvl.tileAt(c, r) !== 1) r++;
      if (r === 15) continue;
      p.reset(c * 16 + 8, r * 16);
      if (search(lvl, enHielo(lvl, v.x) ? HIELO : NORMAL, snap(p), vela(i).test, { minX: v.x - 190, maxX: v.x + 190, maxNodes: 1.2e5 })) { ok = true; break; }
    }
    assert.ok(ok, `velita ${i} inalcanzable`);
  });
});

test('nivel 5: con las guirnaldas apagadas no se cruza, y siempre se puede llegar a su enchufe', () => {
  guirnaldas();
  const p = new Player(lvl, NORMAL);
  for (const [i, col, row] of [[0, 43, 9], [1, 54, 8], [2, 67, 7]]) {
    p.reset(col * 16 + 8, row * 16);
    const th = lvl.thoughts[i];
    const x0 = th.c0 * 16 - 100, x1 = (th.c1 + 2) * 16;
    assert.equal(search(lvl, NORMAL, snap(p), (q) => q.onGround && q.x > x1 - 12, { minX: x0, maxX: x1 + 30, maxNodes: 6e4 }), null, `la guirnalda ${i} se salta sin luz`);
    const e = lvl.enchufes[i];
    assert.ok(search(lvl, NORMAL, snap(p), (q) => q.onGround && Math.abs(q.x - e.x) < 6 && Math.abs(q.y - e.y) < 1, { minX: x0 - 60, maxX: x1 }), `enchufe ${i}`);
  }
  p.reset(123 * 16, 192);
  const nino = lvl.gomitas[3];
  assert.equal(search(lvl, NORMAL, snap(p), (q) => q.onGround && q.y < 110 && Math.abs(q.x - nino.x) < 40, { minX: 119 * 16, maxX: 146 * 16, maxNodes: 1e5 }), null, 'al Niño Dios se llega por las luces de Chif');
});
