// El anuncio que sale al entrar a la página; presenta el nivel 5 como sellado
// (su contraseña secreta está en src/textos/barrio.js, en clave.cerrada).
export default {
  activo: true, // false = no sale nunca
  alerta: '¡ALERTA DE PROMOCIÓN!',
  titulo: '¡Felicidades, Gabis!',
  motivo: 'Nuestro sistema detectó que te portaste muy bien con Nicolás cuando tenía gripa. Te ganaste 2 niveles nuevos:',
  hoy: { sello: 'GRATIS HOY', nivel: 'NIVEL 4', nombre: 'El trineo de Arya', nota: 'Precio normal: 1.000 besos' },
  luego: { sello: 'SELLADO', nivel: 'NIVEL 5', nombre: 'La Nochebuena de Gabis', nota: 'Se abre con una contraseña secreta' },
  jugar: 'JUGAR MI NIVEL GRATIS',
  cerrar: 'AHORITA',
  letrica: 'Promoción válida solo para crespitas. No acumulable con otros novios.',
};
