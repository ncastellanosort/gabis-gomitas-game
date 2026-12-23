// La tablilla del nivel 5: los versos tienen que dar la palabra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { atbash, cuenta, falta, iniciales, normal } from '../src/navidad/clave.js';

test('las iniciales de los versos, con el alfabeto de cabeza, dan la contraseña', () => {
  const T = CONFIG.texts.barrio.clave;
  assert.equal(atbash('GVZNL'), 'TEAMO');
  assert.equal(normal(T.palabra), 'OJOS');
  assert.equal(iniciales(T.versos), 'LQLH');
  assert.equal(atbash(iniciales(T.versos)), normal(T.palabra));
  // Ni los versos ni las ayudas dicen la palabra
  for (const t of [T.titulo, ...T.versos, T.pista, T.vacio, ...T.mal]) assert.ok(!/ojos/i.test(t), t);
});

test('sellado hasta el 24 de diciembre a las 5 pm de Colombia', () => {
  const T = CONFIG.texts.barrio.clave, hora = Date.UTC(2026, 11, 24, 22); // 17:00 en Colombia
  assert.equal(falta(T, hora - 1000), 1000);
  assert.equal(falta(T, hora), 0);
  assert.equal(falta(T, hora + 1e9), 0);
  assert.equal(cuenta(1000), '00:00:01');
  assert.equal(cuenta((86400 + 3600 * 2 + 65) * 1000), '1 día y 02:01:05');
  assert.equal(cuenta(2 * 86400 * 1000), '2 días y 00:00:00');
});
