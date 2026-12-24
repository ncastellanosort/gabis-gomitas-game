// La tablilla del nivel 5: los versos tienen que dar la palabra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../src/config.js';
import { abreSello, atbash, iniciales, normal } from '../src/navidad/clave.js';

test('las iniciales de los versos, con el alfabeto de cabeza, dan la contraseña', () => {
  const T = CONFIG.texts.barrio.clave;
  assert.equal(atbash('GVZNL'), 'TEAMO');
  assert.equal(normal(T.palabra), 'OJOS');
  assert.equal(iniciales(T.versos), 'LQLH');
  assert.equal(atbash(iniciales(T.versos)), normal(T.palabra));
  // Ni los versos ni las ayudas dicen la palabra
  for (const t of [T.titulo, ...T.versos, T.pista, T.vacio, ...T.mal]) assert.ok(!/ojos/i.test(t), t);
});

test('el sello solo se abre con la contraseña secreta', () => {
  const T = CONFIG.texts.barrio.clave;
  for (const t of ['FELIZNAVIDADGABIS', 'feliznavidadgabis', ' Feliz Navidad, Gabis ']) assert.ok(abreSello(T, t), t);
  for (const t of ['', 'FELIZNAVIDAD', 'OJOS', 'FELIZNAVIDADGABI']) assert.ok(!abreSello(T, t), t);
  // Lo que se ve en pantalla no la delata
  const { secreta, ...visible } = T.cerrada;
  for (const t of Object.values(visible).flat()) assert.ok(!normal(t).includes(normal(secreta)), t);
});
