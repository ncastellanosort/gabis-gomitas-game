// Mapa del nivel 2 con la puerta abierta: la casa, la camita y volver al inicio.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, clueT, at, route, startState, log, build, byKind, station, FORK, WALL_TOP } from './pipu-ruta.mjs';

// ======================================================================
// Con la puerta abierta: la casa, la camita y volver hasta el inicio
// ======================================================================
test('pipu: puerta abierta, se alcanza todo (dentro y fuera) y se vuelve al inicio', { timeout: 900000 }, () => {
  const L = build(true);
  const c = (k, p) => clueT(byKind(L, k, p));
  const st = (id) => at(`estación ${id}`, station(L, id).x, G);
  const s = L.suspects;
  const papers = L.papers;
  const last = L.shadowSpots.at(-1);
  const r = route(L, startState(L, station(L, 'door').x, G), [
    c('reloj'),
    st('safe'),
    c('pluma'),
    st('print-caja'),
    st('print-ventana'),
    c('relleno'),
    c('foto', 3),
    st('lab'),
    c('migas'),
    at('camita', L.bed.x - 24, L.bed.y, 14),
    // De vuelta, pasando por todo
    st('lab'),
    c('foto', 3),
    c('relleno'),
    st('print-ventana'),
    st('print-caja'),
    st('safe'),
    c('reloj'),
    st('door'),
    at('nota 2', papers[2].x, papers[2].y),
    c('recibo'),
    at('sombra', last.x, last.y),
    at('camino de arriba', WALL_TOP.x, WALL_TOP.y),
    at('bifurcación', FORK.x, FORK.y),
    c('foto', 2),
    at('bifurcación 2', FORK.x - 32, FORK.y),
    c('envoltorio'),
    at('nota 1', papers[1].x, papers[1].y),
    c('babas'),
    at('tiana', s.tiana.x, s.tiana.y),
    c('foto', 1),
    at('nota 0', papers[0].x, papers[0].y),
    c('foto', 0),
    at('chif', s.chif.x, s.chif.y),
    c('huellas'),
    c('pelos'),
    at('cariñosito', s.carino.x, s.carino.y),
    at('inicio', L.start.x, L.start.y),
  ]);
  log(r);
  assert.ok(r.ok, `tramo imposible: ${r.failed}`);
});
