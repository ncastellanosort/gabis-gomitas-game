// Villancico original en 6/8 (cada compás tiene 6 pasos). Empieza solo con el bajo
// y una cajita de música; cada objeto suma una capa (`from`).
export const songs = {
  nochebuena: {
    bpm: 132,
    tracks: [
      { wave: 'triangle', vol: 0.8, from: 0, bars: [
        'C3 - . G3 - .', 'G2 - . D3 - .', 'A2 - . E3 - .', 'F2 - . C3 - .',
        'C3 - . G3 - .', 'E3 - . B2 - .', 'F2 - . G2 - .', 'C3 - . G2 - .',
        'F2 - . C3 - .', 'C3 - . G3 - .', 'D3 - . A3 - .', 'G2 - . D3 - .',
        'F2 - . C3 - .', 'E3 - . A2 - .', 'D3 - . G2 - .', 'C3 - G2 C3 - .',
      ] },
      { wave: 'sine', vol: 0.4, from: 0, bars: [
        'E5 . G5 . C6 .', 'D5 . G5 . B5 .', 'C5 . E5 . A5 .', 'C5 . F5 . A5 .',
        'E5 . G5 . C6 .', 'E5 . G5 . B5 .', 'F5 . A5 . B5 .', 'E5 . G5 . C6 .',
        'F5 . A5 . C6 .', 'E5 . G5 . C6 .', 'D5 . F5 . A5 .', 'D5 . G5 . B5 .',
        'F5 . A5 . C6 .', 'E5 . G5 . A5 .', 'D5 . F5 . B5 .', 'C5 . E5 . C6 .',
      ] },
      { wave: 'triangle', vol: 0.85, from: 1, bars: [
        'G4 - C5 E5 - D5', 'D5 - B4 G4 - .', 'A4 - C5 E5 - A5', 'G5 - F5 C5 - .',
        'E5 - G5 C6 - B5', 'B5 - G5 E5 - .', 'F5 - E5 D5 - B4', 'C5 - - - . G4',
        'A4 - C5 F5 - F5', 'E5 - G5 E5 - C5', 'D5 - F5 A5 - F5', 'G5 - - - . G5',
        'A5 - F5 C5 - F5', 'G5 - E5 C5 - E5', 'D5 - E5 F5 - B4', 'C5 - - - . .',
      ] },
      { wave: 'square', vol: 0.13, from: 2, bars: [
        'E4 - . G4 - .', 'B3 - . D4 - .', 'C4 - . E4 - .', 'A3 - . C4 - .',
        'G4 - . E4 - .', 'G4 - . B4 - .', 'A4 - . F4 - .', 'E4 - - - . .',
        'F4 - . A4 - .', 'G4 - . E4 - .', 'F4 - . D4 - .', 'B3 - D4 G4 - .',
        'F4 - . A4 - .', 'E4 - . C4 - .', 'F4 - . D4 - .', 'E4 - - - . .',
      ] },
      { wave: 'square', vol: 0.1, from: 3, bars: [ // cascabeles
        'G6 . G6 G6 . G6', 'G6 . G6 G6 . G6', 'A6 . A6 A6 . A6', 'A6 . A6 A6 . A6',
        'G6 . G6 G6 . G6', 'G6 . G6 G6 . G6', 'A6 . A6 B6 . B6', 'C7 . G6 C7 . .',
        'A6 . A6 A6 . A6', 'G6 . G6 G6 . G6', 'A6 . A6 A6 . A6', 'B6 . B6 B6 . B6',
        'A6 . A6 A6 . A6', 'G6 . G6 A6 . A6', 'A6 . A6 B6 . B6', 'C7 . G6 C7 . .',
      ] },
      { wave: 'triangle', vol: 0.4, from: 4, bars: [ // la misma voz, una tercera arriba
        'C5 - E5 G5 - F5', 'G5 - D5 B4 - .', 'C5 - E5 A5 - C6', 'C6 - A5 F5 - .',
        'G5 - C6 E6 - D6', 'D6 - B5 G5 - .', 'A5 - G5 F5 - D5', 'E5 - - - . .',
        'C5 - F5 A5 - A5', 'G5 - C6 G5 - E5', 'F5 - A5 D6 - A5', 'B5 - - - . .',
        'C6 - A5 F5 - A5', 'C6 - G5 E5 - A5', 'F5 - G5 A5 - D5', 'E5 - - - . .',
      ] },
    ],
  },
};

export const sfx = {
  farol: (a) => { a.tone(1100, 1500, 0.06, { wave: 'triangle', vol: 0.14 }); a.arp(['E6', 'B6'], 0.06, 0.2, { wave: 'sine', vol: 0.12, at: 0.05 }); },
  enchufe: (a) => { a.noise(0.05, { vol: 0.22, f0: 6000, f1: 2500, type: 'highpass' }); a.tone(120, 130, 0.25, { wave: 'sawtooth', vol: 0.06 }); a.arp(['C5', 'G5', 'C6', 'E6'], 0.06, 0.2, { wave: 'triangle', vol: 0.2, at: 0.08 }); },
  apagon: (a) => { a.noise(0.08, { vol: 0.14, f0: 5000, f1: 900 }); a.tone(420, 110, 0.25, { wave: 'triangle', vol: 0.16 }); },
  desenredo: (a) => { a.arp(['G5', 'E5', 'A5', 'F5', 'B5', 'C6'], 0.05, 0.1, { vol: 0.14 }); a.arp(['E6', 'G6', 'C7'], 0.07, 0.25, { wave: 'triangle', vol: 0.18, at: 0.34 }); },
  recuerdo: (a) => a.arp(['G5', 'D6', 'B5', 'G6'], 0.13, 0.7, { wave: 'sine', vol: 0.2 }),
  estrella: (a) => { a.tone(500, 1900, 1.5, { wave: 'sine', vol: 0.14 }); a.arp(['C6', 'D6', 'E6', 'G6', 'C7'], 0.28, 0.3, { wave: 'triangle', vol: 0.12 }); },
  cohete: (a) => { a.tone(500, 1500, 0.3, { wave: 'sine', vol: 0.06 }); a.noise(0.4, { vol: 0.16, f0: 1400, f1: 160, at: 0.3 }); },
};
