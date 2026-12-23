// El anuncio que sale al entrar a la página, hasta que se abra el nivel 5
// (la fecha está en src/textos/barrio.js, en clave.desde).
export default {
  activo: true, // false = no sale nunca
  alerta: '¡ALERTA DE PROMOCIÓN!',
  titulo: '¡Felicidades, Gabis!',
  motivo: 'Nuestro sistema detectó que te portaste muy bien con Nicolás cuando tenía gripa. Te ganaste 2 niveles nuevos:',
  hoy: { sello: 'GRATIS HOY', nivel: 'NIVEL 4', nombre: 'El trineo de Arya', nota: 'Precio normal: 1.000 besos' },
  luego: { sello: 'EL 24 A LAS 5 PM', nivel: 'NIVEL 5', nombre: 'La Nochebuena de Gabis', nota: 'Se abre en' },
  jugar: 'JUGAR MI NIVEL GRATIS',
  cerrar: 'AHORITA',
  letrica: 'Promoción válida solo para crespitas. No acumulable con otros novios.',
};
