// Anuncio de los niveles nuevos al entrar a la página.

export function createAnuncio({ T, sprites, onJugar, onCerrar }) {
  const $ = (id) => document.getElementById(id);
  const caja = $('screen-anuncio');
  const cerrar = () => {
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
      if (!T.activo) return false;
      $('anuncio-alerta').textContent = T.alerta;
      $('anuncio-titulo').textContent = T.titulo;
      $('anuncio-motivo').textContent = T.motivo;
      $('anuncio-letrica').textContent = T.letrica;
      $('anuncio-jugar').textContent = T.jugar;
      $('anuncio-cerrar').textContent = T.cerrar;
      boleta($('boleta-hoy'), T.hoy, sprites.hoy);
      boleta($('boleta-luego'), T.luego, sprites.luego);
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
