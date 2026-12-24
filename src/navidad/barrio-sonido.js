// Efectos del nivel 5 en primera persona (la canción es la de nochebuena-sonido.js).
export const songs = {};
export const sfx = {
  paso: (a) => a.noise(0.07, { vol: 0.07, f0: 1500, f1: 500 }),
  patin: (a) => a.noise(0.22, { vol: 0.05, f0: 5200, f1: 2600, type: 'bandpass' }),
  caja: (a) => { a.noise(0.12, { vol: 0.18, f0: 1800, f1: 500 }); a.tone(220, 330, 0.1, { wave: 'triangle', vol: 0.14, at: 0.06 }); },
  jalon: (a) => { a.tone(300, 720, 0.12, { wave: 'triangle', vol: 0.18 }); a.noise(0.05, { vol: 0.1, f0: 4000, f1: 2000, at: 0.05 }); },
  bufanda: (a) => a.arp(['E5', 'A5', 'C6'], 0.08, 0.2, { wave: 'triangle', vol: 0.2 }),
  cerrada: (a) => { a.tone(150, 120, 0.08, { vol: 0.16 }); a.tone(150, 110, 0.1, { vol: 0.16, at: 0.12 }); a.tone(100, 104, 0.4, { wave: 'sawtooth', vol: 0.05, at: 0.24 }); },
  latido: (a) => { for (const [at, vol] of [[0, 0.42], [0.26, 0.3]]) { a.tone(120, 58, 0.16, { wave: 'sine', vol, at }); a.tone(190, 95, 0.08, { wave: 'triangle', vol: vol * 0.45, at }); } }, // el triangular es para que se oiga en un celular
  cajita: (a) => { a.noise(0.05, { vol: 0.14, f0: 3500, f1: 1200 }); a.tone(260, 420, 0.25, { wave: 'triangle', vol: 0.1, at: 0.04 }); },
  corazonOro: (a) => { a.arp(['G5', 'B5', 'D6', 'G6', 'B6', 'D7'], 0.1, 0.7, { wave: 'triangle', vol: 0.2 }); a.arp(['G6', 'D7'], 0.2, 1, { wave: 'sine', vol: 0.12, at: 0.6 }); },
  porton: (a) => { a.tone(90, 60, 0.5, { wave: 'sawtooth', vol: 0.1 }); a.noise(0.5, { vol: 0.12, f0: 700, f1: 200 }); a.noise(0.1, { vol: 0.2, f0: 5000, f1: 1500, at: 0.5 }); },
};
