// Anuncio de los niveles nuevos al entrar a la página.
import { cuenta, falta } from './clave.js';

export function createAnuncio({ T, clave, sprites, onJugar, onCerrar }) {
  const $ = (id) => document.getElementById(id);
  const caja = $('screen-anuncio');
  let reloj = null;
  const cerrar = () => {
    clearInterval(reloj);
    caja.hidden = true;
    $('screen-title').inert = false;
  };
  const boleta = (el, B, sp) => {
    el.querySelector('.sello').textContent = B.sello;
    el.querySelector('.lv-tag').textContent = B.nivel;
    el.querySelector('b').textContent = B.nombre;
    el.querySelector('.nota').textContent = B.nota;
    const c = el.querySelector('canvas');
    c.width = sp.w; c.height = sp.h;
    c.getContext('2d').drawImage(sp.c, 0, 0);
  };
  return {
    open() {
      if (!T.activo || !falta(clave)) return false;
      $('anuncio-alerta').textContent = T.alerta;
      $('anuncio-titulo').textContent = T.titulo;
      $('anuncio-motivo').textContent = T.motivo;
      $('anuncio-letrica').textContent = T.letrica;
      $('anuncio-jugar').textContent = T.jugar;
      $('anuncio-cerrar').textContent = T.cerrar;
      boleta($('boleta-hoy'), T.hoy, sprites.hoy);
      boleta($('boleta-luego'), T.luego, sprites.luego);
      const tic = () => {
        const ms = falta(clave);
        if (!ms) { cerrar(); onCerrar(); return; } // ya se abrió: el anuncio sobra
        $('boleta-luego').querySelector('.nota').textContent = `${T.luego.nota} ${cuenta(ms)}`;
      };
      tic();
      reloj = setInterval(tic, 500);
      $('anuncio-jugar').onclick = () => { cerrar(); onJugar(); };
      $('anuncio-cerrar').onclick = () => { cerrar(); onCerrar(); };
      caja.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); cerrar(); onCerrar(); } };
      caja.hidden = false;
      $('screen-title').inert = true;
      $('anuncio-jugar').focus({ preventScroll: true });
      return true;
    },
  };
}
