// La tablilla sellada que guarda el nivel 5: hay que descifrar una palabra para entrar.
// Las iniciales de los versos, pasadas por el Atbash (A↔Z, B↔Y...), dan la palabra.
export const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const normal = (t) => t.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '');
export const atbash = (t) => [...normal(t)].map((l) => LETRAS[25 - LETRAS.indexOf(l)]).join('');
export const iniciales = (versos) => versos.map((v) => normal(v)[0]).join('');

// La contraseña que abre el sello. No importan mayúsculas, tildes ni espacios.
export const abreSello = (T, texto) => normal(texto) === normal(T.cerrada.secreta);

// Pantalla (solo en el navegador). onOpen se llama cuando la palabra es la correcta.
export function createClave({ T, sfx }) {
  const $ = (id) => document.getElementById(id);
  const caja = $('screen-clave');
  const palabra = normal(T.palabra);
  const campo = $('clave-campo');
  let sellada = true, puesto = '', fallas = 0, quieta = false, alAbrir = null;
  const nuevo = (tag, clase, texto) => { const e = document.createElement(tag); e.className = clase; e.textContent = texto; return e; };

  $('clave-titulo').textContent = T.titulo;
  $('clave-volver').textContent = T.volver;
  campo.setAttribute('aria-label', T.cerrada.pide);
  $('clave-entrar').textContent = T.cerrada.entrar;
  const casillas = [...palabra].map(() => nuevo('span', 'casilla', ''));
  $('clave-casillas').append(...casillas);
  for (const l of [...LETRAS, '←']) {
    const b = nuevo('button', 'tecla', l);
    b.type = 'button';
    if (l === '←') b.setAttribute('aria-label', T.borrar);
    b.addEventListener('click', () => (l === '←' ? borrar() : poner(l)));
    $('clave-teclas').append(b);
  }

  const pintar = () => casillas.forEach((c, i) => { c.textContent = puesto[i] || ''; });
  function borrar() { if (!quieta) { puesto = puesto.slice(0, -1); pintar(); sfx('paso'); } }
  function poner(l) {
    if (quieta || puesto.length >= palabra.length) return;
    puesto += l;
    pintar();
    sfx('click');
    if (puesto.length < palabra.length) return;
    quieta = true;
    setTimeout(revisar, 350); // que alcance a ver la última letra
  }
  function revisar() {
    if (caja.hidden) return;
    if (puesto === palabra) {
      caja.classList.add('abierta');
      $('clave-mensaje').textContent = T.bien;
      sfx('porton');
      setTimeout(() => sfx('celebrate'), 350);
      setTimeout(() => { if (!caja.hidden) { cerrar(); alAbrir(); } }, 2200);
      return;
    }
    fallas++;
    $('clave-mensaje').textContent = T.mal[Math.min(fallas, T.mal.length) - 1];
    sfx('cerrada');
    caja.classList.add('no');
    setTimeout(() => { caja.classList.remove('no'); puesto = ''; pintar(); quieta = false; }, 600);
  }
  function cerrar() {
    campo.value = '';
    campo.blur();
    caja.hidden = true;
    $('screen-title').inert = false;
  }
  // El teclado escribe en la tablilla y no llega al juego (M = silencio, P = pausa...).
  window.addEventListener('keydown', (e) => {
    if (caja.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    // Sellada: las teclas son del campo de texto (pero tampoco llegan al juego).
    if (sellada && e.key !== 'Escape') { e.stopPropagation(); return; }
    const l = e.key.length === 1 ? normal(e.key) : '';
    if (e.key === 'Escape') { if (!caja.classList.contains('abierta')) cerrar(); } else if (e.key === 'Backspace') borrar();
    else if (l) { if (!e.repeat) poner(l); } else { e.stopPropagation(); return; }
    e.preventDefault();
    e.stopPropagation();
  }, true);
  $('clave-volver').addEventListener('click', () => { if (!caja.classList.contains('abierta')) { sfx('click'); cerrar(); } });

  // Sellada hasta que se escriba la contraseña secreta; ahí aparece el acertijo.
  function mostrar() {
    caja.classList.toggle('sellada', sellada);
    quieta = sellada;
    $('clave-versos').replaceChildren(...(sellada ? T.cerrada.versos : T.versos).map((v) => nuevo('p', '', v)), ...(sellada ? [] : [nuevo('p', 'pista', T.pista)]));
    $('clave-mensaje').textContent = sellada ? T.cerrada.pide : T.vacio;
  }
  $('clave-secreta').addEventListener('submit', (e) => {
    e.preventDefault();
    if (!sellada || !normal(campo.value)) return;
    if (!abreSello(T, campo.value)) {
      $('clave-mensaje').textContent = T.cerrada.mal;
      sfx('cerrada');
      campo.select();
      return;
    }
    sellada = false;
    campo.value = '';
    campo.blur(); // esconde el teclado del celular
    sfx('porton');
    mostrar();
  });

  return {
    get sellada() { return sellada; },
    open(onOpen) {
      alAbrir = onOpen;
      puesto = ''; fallas = 0;
      caja.classList.remove('abierta', 'no');
      mostrar();
      pintar();
      caja.hidden = false;
      $('screen-title').inert = true;
      if (sellada) campo.focus({ preventScroll: true }); else document.activeElement?.blur?.();
    },
  };
}
