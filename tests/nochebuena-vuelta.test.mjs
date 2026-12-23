// Nivel 5: desde el final se puede volver por todo lo que falte.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Player } from '../src/player.js';
import { snap, search } from './solver.mjs';
import { lvl, NORMAL, VUELTA, guirnaldas } from './nochebuena-ruta.mjs';

test('nivel 5: se puede volver desde la plaza hasta su calle recogiendo todo', () => {
  guirnaldas(0, 1, 2, 3);
  const p = new Player(lvl, NORMAL);
  p.reset(176 * 16, 192);
  let s = snap(p);
  for (const t of VUELTA) {
    const r = search(lvl, t.physics || NORMAL, s, t.test, { minX: Math.min(s[0], t.x) - 130, maxX: Math.max(s[0], t.x) + 130 });
    assert.ok(r, `no se puede volver a: ${t.name}`);
    s = r.end;
  }
});
