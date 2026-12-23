// Música y efectos del nivel 4. La canción suma instrumentos con cada entrega.
export const songs = {
  trineo: {
    bpm: 132,
    tracks: [
      { wave: 'triangle', vol: 0.9, from: 0, bars: [
        'G2 . D3 . B2 . D3 .', 'E3 . B2 . G2 . B2 .', 'C3 . G2 . E3 . G2 .', 'D3 . A2 . F#3 . A2 .',
        'G2 . D3 . B2 . D3 .', 'B2 . F#3 . D3 . F#3 .', 'C3 . G3 . D3 . A3 .', 'G2 . D3 . G3 - . .',
      ] },
      { wave: 'square', vol: 0.4, from: 0, bars: [
        'D5 . G5 A5 B5 - A5 G5', 'E5 - G5 . B5 - . .', 'C6 - B5 A5 G5 . E5 .', 'F#5 - A5 - D5 - . .',
        'D5 . G5 A5 B5 - D6 .', 'D6 - C6 B5 F#5 - . .', 'E5 G5 C6 B5 A5 - F#5 .', 'G5 - - . D5 . G5 .',
      ] },
      { wave: 'triangle', vol: 0.5, from: 2, bars: [
        'B4 - - - D5 - - -', 'G4 - - - B4 - - -', 'E5 - - - C5 - - -', 'A4 - - - F#4 - - -',
        'B4 - - - D5 - - -', 'F#5 - - - D5 - - -', 'C5 - - - A4 - - -', 'B4 - - - - - . .',
      ] },
      { wave: 'sine', vol: 0.4, from: 4, bars: [
        'G6 . . D6 . . G6 .', 'E6 . . B5 . . E6 .', 'G6 . . E6 . . C6 .', 'A6 . . F#6 . . D6 .',
        'G6 . . B6 . . G6 .', 'F#6 . . D6 . . B5 .', 'E6 . . G6 . . A6 .', 'B6 . G6 . D6 . G6 .',
      ] },
    ],
  },
};

export const sfx = {
  'tr-soltar': (a) => a.tone(900, 300, 0.32, { wave: 'sine', vol: 0.22 }),
  'tr-entrega': (a) => {
    a.arp(['G5', 'B5', 'D6', 'G6', 'B6'], 0.06, 0.18, { vol: 0.18 });
    a.arp(['D7', 'G7'], 0.08, 0.3, { wave: 'triangle', vol: 0.16, at: 0.3 });
  },
  'tr-puf': (a) => a.noise(0.14, { vol: 0.16, f0: 1400, f1: 400 }),
  'tr-fallo': (a) => a.arp(['E5', 'D5'], 0.12, 0.16, { wave: 'triangle', vol: 0.18 }),
  'tr-nube': (a) => { a.noise(0.35, { vol: 0.24, f0: 900, f1: 250 }); a.tone(260, 150, 0.25, { wave: 'sine', vol: 0.18 }); },
  'tr-turbo': (a) => { a.noise(0.4, { vol: 0.12, f0: 800, f1: 4200, type: 'bandpass' }); a.arp(['D6', 'G6', 'D7'], 0.05, 0.2, { wave: 'triangle', vol: 0.18 }); },
  'tr-tramo': (a) => a.arp(['G4', 'D5', 'G5'], 0.12, 0.4, { wave: 'triangle', vol: 0.2 }),
  'tr-cascabel': (a) => { for (const at of [0, 0.12, 0.24]) a.noise(0.06, { vol: 0.1, f0: 7000, f1: 5000, type: 'highpass', at }); },
  'tr-fuegos': (a) => { a.noise(0.3, { vol: 0.14, f0: 2600, f1: 300 }); a.arp(['G6', 'D7'], 0.06, 0.15, { wave: 'sine', vol: 0.08, at: 0.1 }); },
};
