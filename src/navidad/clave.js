// La tablilla sellada que guarda el nivel 5: hay que descifrar una palabra para entrar.
// Las iniciales de los versos, pasadas por el Atbash (A↔Z, B↔Y...), dan la palabra.
export const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const normal = (t) => t.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '');
export const atbash = (t) => [...normal(t)].map((l) => LETRAS[25 - LETRAS.indexOf(l)]).join('');
export const iniciales = (versos) => versos.map((v) => normal(v)[0]).join('');

// Cuánto falta para que se pueda entrar (en ms; 0 = ya se puede).
export const falta = (T, ahora = Date.now()) => Math.max(0, Date.parse(T.desde) - ahora);
export function cuenta(ms) {
  const s = Math.ceil(ms / 1000), dos = (n) => String(n).padStart(2, '0');
  const d = Math.floor(s / 86400);
  return `${d ? `${d} ${d === 1 ? 'día' : 'días'} y ` : ''}${dos(Math.floor(s / 3600) % 24)}:${dos(Math.floor(s / 60) % 60)}:${dos(s % 60)}`;
}

// Pantalla (solo en el navegador). onOpen se llama cuando la palabra es la correcta.
export function createClave({ T, sfx }) {
  const $ = (id) => document.getElementById(id);
  const caja = $('screen-clave');
  const palabra = normal(T.palabra);
  let reloj = null, puesto = '', fallas = 0, quieta = false, alAbrir = null;
  const nuevo = (tag, clase, texto) => { const e = document.createElement(tag); e.className = clase; e.textContent = texto; return e; };

  $('clave-titulo').textContent = T.titulo;
  $('clave-volver').textContent = T.volver;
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
    clearInterval(reloj);
    caja.hidden = true;
    $('screen-title').inert = false;
  }
  // El teclado escribe en la tablilla y no llega al juego (M = silencio, P = pausa...).
  window.addEventListener('keydown', (e) => {
    if (caja.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    const l = e.key.length === 1 ? normal(e.key) : '';
    if (e.key === 'Escape') { if (!caja.classList.contains('abierta')) cerrar(); } else if (e.key === 'Backspace') borrar();
    else if (l) { if (!e.repeat) poner(l); } else { e.stopPropagation(); return; }
    e.preventDefault();
    e.stopPropagation();
  }, true);
  $('clave-volver').addEventListener('click', () => { if (!caja.classList.contains('abierta')) { sfx('click'); cerrar(); } });

  // Sellada hasta su fecha: solo se ve la cuenta regresiva. Si llega la hora, aparece el acertijo.
  function mostrar() {
    const ms = falta(T);
    clearInterval(reloj);
    caja.classList.toggle('sellada', ms > 0);
    quieta = ms > 0;
    $('clave-versos').replaceChildren(...(ms ? T.cerrada.versos : T.versos).map((v) => nuevo('p', '', v)), ...(ms ? [] : [nuevo('p', 'pista', T.pista)]));
    $('clave-mensaje').textContent = T.vacio;
    if (!ms) return;
    const tic = () => {
      const m = falta(T);
      if (m) $('clave-mensaje').textContent = `${T.cerrada.falta} ${cuenta(m)}`; else mostrar();
    };
    reloj = setInterval(tic, 500);
    tic();
  }

  return {
    open(onOpen) {
      alAbrir = onOpen;
      puesto = ''; fallas = 0;
      caja.classList.remove('abierta', 'no');
      mostrar();
      pintar();
      caja.hidden = false;
      $('screen-title').inert = true;
      document.activeElement?.blur?.();
    },
  };
}
