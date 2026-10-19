// Pixel art original del juego, dibujado píxel a píxel desde código.
// Cada sprite es una lista de filas; cada letra es un color de la paleta
// y el punto es transparente. Los personajes se arman por capas
// (piernas + torso + cabeza + cara) para poder animarlos y cambiarles la expresión.

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function flip(src) {
  const c = makeCanvas(src.width, src.height);
  const x = c.getContext('2d');
  x.translate(src.width, 0);
  x.scale(-1, 1);
  x.drawImage(src, 0, 0);
  return c;
}

export function fromRows(name, rows, pal) {
  const w = rows[0].length;
  const c = makeCanvas(w, rows.length);
  const x = c.getContext('2d');
  rows.forEach((row, y) => {
    if (row.length !== w) throw new Error(`Sprite "${name}", fila ${y}: ancho ${row.length}, se esperaba ${w}`);
    for (let i = 0; i < w; i++) {
      const ch = row[i];
      if (ch === '.') continue;
      if (!pal[ch]) throw new Error(`Sprite "${name}": color "${ch}" sin definir`);
      x.fillStyle = pal[ch];
      x.fillRect(i, y, 1, 1);
    }
  });
  return { c, f: flip(c), w, h: rows.length };
}

const mapRows = (name, set, pal) => Object.fromEntries(Object.entries(set).map(([k, rows]) => [k, fromRows(`${name}.${k}`, rows, pal)]));

// ------------------------------------------------------------------
// ELLA  (16 x 24: cabeza 14 filas, torso 7, piernas 5)
// ------------------------------------------------------------------
// Peinado de cebollita: moño crespo arriba, crespitos sueltos a los lados
// y areticos dorados (g).
const HER_HEAD = [
  '....hHoHHoh.....',
  '...hHoHHhHoHh...',
  '...hHHoHHoHHh...',
  '....hHHhHHHh....',
  '...hHHoHHHoHHh..',
  '..hHoHssssssHoh.',
  '..hHHssssssssHh.',
  '..oHssssssssssh.',
  '..o.ssssssssss.o',
  '...ogssssssssgo.',
  '...o.ssssssss.o.',
  '......SssssS....',
  '................',
  '................',
];

// Caras (8 x 6), una por estado emocional. Se pintan sobre la cabeza.
const HER_FACES = [
  // 0 · muy brava
  ['k......k', '.kk..kk.', '.wk..wk.', '........', '...mm...', '..m..m..'],
  // 1 · brava pero sorprendida
  ['.kk....k', '.....kk.', '.wk..wk.', '.wk..wk.', '...mm...', '...mm...'],
  // 2 · se le escapa una sonrisita (mira para otro lado)
  ['........', '.kk..kk.', '.kw..kw.', '.kw..kw.', '.....m..', '..mmm...'],
  // 3 · contenta
  ['.kk..kk.', '........', '.wk..wk.', '.wk..wk.', 'b.m..m.b', '...mm...'],
  // 4 · muy feliz
  ['........', '..k...k.', '.k.k.k.k', 'b......b', 'b.mmmm.b', '...rr...'],
  // 5 · enamorada
  ['........', '.p.p.p.p', '.ppp.ppp', '..p...p.', 'b.mmmm.b', '..mrrm..'],
];
const HER_BLINK = ['........', '........', '.ss..ss.', '.kk..kk.', '........', '........'];
// Caras del nivel 3 (de 0 a 5 pedacitos): triste, pensativa, sonrisita,
// contenta, muy feliz y en paz (ojitos cerrados).
const HER_FACES_TIEMPO = [
  ['..k..k..', '.k....k.', '.wk..wk.', '.kk..kk.', '.t.mm...', '..m..m..'],
  ['........', '.kk..kk.', '.kw..kw.', '.kw..kw.', '........', '...mm...'],
  HER_FACES[2],
  HER_FACES[3],
  HER_FACES[4],
  ['........', '........', '.k.k.k.k', '..k...k.', 'b.m..m.b', '...mm...'],
];

// Top negro sin mangas (y, con brillo Y), brazos (s), manillas doradas (g) y pantalón (v).
const HER_PANTS = ['.....vvvvvv.....', '.....vvVVvv.....'];
const HER_TORSO = {
  idle: ['......yyyy......', '....syyyyyys....', '....syYyyyys....', '....gyyyyyyg....', '....syyyyyys....', ...HER_PANTS],
  crossed: ['......yyyy......', '....syyyyyys....', '....sgssSsgs....', '.....yyyyyy.....', '.....yyyyyy.....', ...HER_PANTS],
  swing: ['......yyyy......', '....syyyyyys....', '....gyYyyyyg....', '...s.yyyyyy.s...', '.....yyyyyy.....', ...HER_PANTS],
  up: ['......yyyy......', '....syyyyyys....', '..sgsyYyyyysgs..', '.....yyyyyy.....', '.....yyyyyy.....', ...HER_PANTS],
  fall: ['.s....yyyy....s.', '..g.syyyyyys.g..', '...ssyYyyyyss...', '.....yyyyyy.....', '.....yyyyyy.....', ...HER_PANTS],
};

const HER_LEGS = {
  stand: ['.....ss..ss.....', '.....ss..ss.....', '.....ss..ss.....', '.....ww..ww.....', '.....ppp.ppp....'],
  tap: ['.....ss..ss.....', '.....ss..ss.....', '.....ss..ss.....', '.....ww..wwp....', '.....ppp.pp.....'],
  stride: ['.....sss.ss.....', '....ss...ss.....', '....ss....ss....', '....ww....ww....', '....ppp...ppp...'],
  passR: ['.....ss..ss.....', '.....ss..ss.....', '.....ss..ww.....', '.....ww..ppp....', '.....ppp........'],
  passL: ['.....ss..ss.....', '.....ss..ss.....', '.....ww..ss.....', '.....ppp.ww.....', '.........ppp....'],
  jump: ['.....ss..ss.....', '.....ss..ss.....', '....sss..ww.....', '....ww...ppp....', '....ppp.........'],
  fall: ['.....ss..ss.....', '....ss....ss....', '....ss....ss....', '....ww....ww....', '...ppp....ppp...'],
  squat: ['................', '................', '....sss..sss....', '....ww....ww....', '...ppp....ppp...'],
};

// ------------------------------------------------------------------
// ÉL  (16 x 26: cabeza 11 filas, torso filas 8-19, piernas 6)
// ------------------------------------------------------------------
const HIM_HEAD = [
  '.....kkkkkk.....',
  '...kkkKKkkkkk...',
  '..kkkKkkkkkkkk..',
  '..kkkkkkkkkkkk..',
  '..kkkttkttttkk..',
  '..kttttttttttk..',
  '..kttttttttttk..',
  '..TttttttttttT..',
  '...tttttttttt...',
  '...tttttttttt...',
  '....TttttttT....',
];

const HIM_FACES = {
  nervous: ['.......q', '.wk..wkq', '.wk..wk.', '..m.m...', '.m.m.m..'],
  happy: ['........', '.wk..wk.', '.wk..wk.', '.m....m.', '..mmmm..'],
  love: ['........', '..k...k.', '.k.k.k.k', 'b.mmmm.b', '...mm...'],
};

const HIM_LOW = ['.....nnnnnn.....', '.....nnNNnn.....', '.....nn..nn.....'];
// Camiseta blanca de manga corta (j / J), brazos (t) y relojito (g) en la muñeca.
const HIM_TORSO = {
  hold: ['................', '................', '................', '......jwwj......', '....jjjwwjjj....', '...jjjjwwjjjj...', '...tJjjwwjjjttt.', '...gJjjwwjjj....', '...t.jjjjjj.....', ...HIM_LOW],
  waveA: ['.t..............', '.g..............', '.tj.............', '..jj..jwwj......', '...jjjjwwjjj....', '....jjjwwjjjj...', '....Jjjwwjjjttt.', '....Jjjwwjjj....', '.....jjjjjj.....', ...HIM_LOW],
  waveB: ['t...............', '.g..............', '.tj.............', '..jj..jwwj......', '...jjjjwwjjj....', '....jjjwwjjjj...', '....Jjjwwjjjttt.', '....Jjjwwjjj....', '.....jjjjjj.....', ...HIM_LOW],
  cheer: ['.t............t.', '.g............t.', '.tj..........jt.', '..jj..jwwj..jj..', '...jjjjwwjjjj...', '....jjjwwjjj....', '....Jjjwwjjj....', '....Jjjwwjjj....', '.....jjjjjj.....', ...HIM_LOW],
};
const HIM_LEGS = {
  stand: ['.....nn..nn.....', '.....nn..nn.....', '.....nn..nn.....', '.....nn..nn.....', '.....rr..rr.....', '.....rrW.rrW....'],
  hop: ['.....nn..nn.....', '.....nn..nn.....', '....nnn..nn.....', '....rr...rrW....', '....rrW.........', '................'],
};

// ------------------------------------------------------------------
// OBJETOS
// ------------------------------------------------------------------
const BAG = ['w.w.w.w.w', 'wwwwwwwww', 'pPPPPPPPp', 'pPrPyPgPp', 'pPPPPPPPp', 'pPgPrPyPp', 'pPPPPPPPp', 'pPyPgPrPp', 'pPPPPPPPp', 'ppppppppp'];

const GOMITA = [
  '.dd......dd.',
  'dlod....dood',
  'dooddddddood',
  '.dolooooood.',
  '.dolkookood.',
  '.dooooooood.',
  '..doollood..',
  'ddoooooooodd',
  'dolooooooood',
  'ddoloooooodd',
  '.dolooooood.',
  '.dooooooood.',
  '.dooddddood.',
  '..dd....dd..',
];
export const GOMITA_COLORS = [
  { o: '#ff4d6d', l: '#ffb3c1', d: '#c9184a' },
  { o: '#ff9f1c', l: '#ffd59e', d: '#d86f00' },
  { o: '#ffd60a', l: '#fff3a6', d: '#c79a00' },
  { o: '#52d273', l: '#c3f5cf', d: '#1f9d55' },
  { o: '#b06cff', l: '#e3ccff', d: '#7b2fd4' },
];

const HEART = ['.rr.rr.', 'rwrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
const HEART_SMALL = ['.r.r.', 'rrrrr', '.rrr.', '..r..'];
const HEART_BIG = [
  '..rrr...rrr..',
  '.rrrrr.rrrrr.',
  'rrwwrrrrrrrrr',
  'rrwrrrrrrrrrr',
  'rrrrrrrrrrrrr',
  'rrrrrrrrrrrrr',
  '.rrrrrrrrrrr.',
  '..rrrrrrrrr..',
  '...rrrrrrr...',
  '....rrrrr....',
  '.....rrr.....',
  '......r......',
];
const HEART_COLORS = ['#ff4d6d', '#ff8fb8', '#ff6fa3'];

const SPRING = [
  '....rrrrrrrr....',
  '..rrwwrrrrwwrr..',
  '.rrrwwrrrrwwrrr.',
  '.rrrrrrwwrrrrrr.',
  'rrwrrrrwwrrrrwrr',
  'rrrrrrrrrrrrrrrr',
  '.RRRRRRRRRRRRRR.',
  '....cccccccc....',
  '....cckcckcc....',
  '....cccccccc....',
  '...cccccccccc...',
  '...CCCCCCCCCC...',
];

const SIGN = [
  '..............',
  '.bbbbbbbbbb...',
  '.bLLLLLLLLbb..',
  '.bLLLLLwLLLbb.',
  '.bLwwwwwwLLLbb',
  '.bLLLLLwLLLbb.',
  '.bLLLLLLLLbb..',
  '.bbbbbbbbbb...',
  '.....bB.......',
  '.....bB.......',
  '.....bB.......',
  '.....bB.......',
  '.....bB.......',
  '.....bB.......',
  '.....bB.......',
  '.....bB.......',
];

const FLOWER_A = ['.ppp..', 'ppypp.', '.ppp..', '..g...', '.gg...', '..g...', '..g...'];
const FLOWER_B = ['.p.p..', 'ppppp.', '.ppp..', '..g...', '..gg..', '..g...', '..g...'];
const FLOWER_COLORS = ['#ff8fb8', '#ffffff', '#ffd75e', '#c39bff'];
const TUFT = ['.g...g.', '.g.g.g.', 'gG.g.Gg', '.gGgGg.'];
const ANGER = ['..r.r..', 'rr...rr', '.......', 'rr...rr', '..r.r..'];
const BUTTERFLY = [
  ['bb...bb', 'bbb.bbb', '.bbkbb.', '.bb.bb.'],
  ['.......', '.b...b.', '.bbkbb.', '.b...b.'],
];

// ------------------------------------------------------------------
// ARYA (cocker naranjita, 18 x 13), CHIF, TIANA y PIPU
// ------------------------------------------------------------------
const ARYA_HEAD = ['...........aaaa...', '..........aaaaaa..', '.........eeaaakaa.', '.........eeaaaaaan'];
const ARYA_BODY = ['aa.aaaaaaeeeaaa...', '.aaaaaaaaaeeaa....', '..aaaaaaaaaeww....', '..aaaaaaaaaaww....', '..aaaaaaaaaaa.....'];
const ARYA = {
  stand: [...ARYA_HEAD, 'a........eeeaaaww.', ...ARYA_BODY, '..aa.aa..aa.aa....', '..aa.aa..aa.aa....', '..ww.ww..ww.ww....'],
  wag: [...ARYA_HEAD, '.a.......eeeaaaww.', ...ARYA_BODY, '..aa.aa..aa.aa....', '..aa.aa..aa.aa....', '..ww.ww..ww.ww....'],
  run1: [...ARYA_HEAD, 'a........eeeaaaww.', ...ARYA_BODY, '..aa..aa.aa..aa...', '.aa....a.a....aa..', '.ww....w.w....ww..'],
  run2: [...ARYA_HEAD, 'a........eeeaaaww.', ...ARYA_BODY, '...aaa....aaa.....', '...aa.....aa......', '...ww.....ww......'],
  sit: [
    ...ARYA_HEAD,
    '.........eeeaaaww.',
    '.........eeeaaa...',
    '......aaaaeeaa....',
    '....aaaaaaaeww....',
    '...aaaaaaaaaww....',
    'a.aaaaaaaaaaa.....',
    'aaaaaaaaaaa.aa....',
    '.aaaaaaa.aa.aa....',
    '..wwww...ww.ww....',
  ],
};

// Chif es un panda rojo: orejitas redondas con borde blanco, carita blanca,
// patas oscuras y cola de anillos.
const CHIF = [
  '........ww....ww',
  '........oooooooo',
  '........owoooowo',
  '........okooooko',
  '........wwwoowww',
  '.........wwnnww.',
  '.......oooobb...',
  '......ooooobbb..',
  '.....oooooobbb..',
  '.oo..oooooobbb..',
  'owwo.ooooobbbb..',
  'oowwo.bbb.bbb...',
  '.oowo.bbb.bbb...',
];

// El Cariñosito: osito de peluche azul, gruñón, con una nube de lluvia en la panza.
const CARINO = [
  '......bb......',
  '.bb..bbbb..bb.',
  'bBBbbbbbbbbBBb',
  '.bbbbbbbbbbbb.',
  '.bkkbbbbbbkkb.',
  '.bbkbbbbbbkbb.',
  '.bbbbwwwwbbbb.',
  '.bbbwwnnwwbbb.',
  '..bbwwmmwwbb..',
  '..bbbbbbbbbb..',
  '.bbbwwwwwwbbb.',
  'bbbwwccccwwbbb',
  'bbbwccccccwbbb',
  '.bbwwcwcwwwbb.',
  '.bbbbwwwwbbbb.',
  'bbdbb....bbdbb',
];

// Segundo cuadro de Chif: la colita arriba.
const CHIF_WAG = [
  ...CHIF.slice(0, 8),
  '.oo..oooooobbb..',
  'owwo.oooooobbb..',
  'oowwoooooobbbb..',
  '.oowo.bbb.bbb...',
  '......bbb.bbb...',
];
const TALK = ['.wwwwwww.', 'wwwwwwwww', 'wkwwkwwkw', 'wwwwwwwww', '.wwwwwww.', '...ww....', '...w.....'];

const TIANA = [
  '..bb......bb..',
  '..bpb....bpb..',
  '..bpb....bpb..',
  '..bpb....bpb..',
  '..bbbbbbbbbb..',
  '.bbbwwwwwwbbb.',
  '.bbwwwwwwwwbb.',
  '.bbffffffffbb.',
  '.bbfkkffkkfbb.', // ojitos rasgados
  '.bbffffffffbb.',
  '..bbffmmffbb..',
  '...bbbbbbbb...',
  '..bbbbbbbbbb..',
  '.fbbbbwwbbbbf.',
  '..bbbbwwbbbb..',
  '..bbbbbbbbbb..',
  '..bbb....bbb..',
  '..BBB....BBB..',
];

const PIPU = [
  '....kkkkkk....',
  '...kkkkkkkk...',
  '..kkeekkeekk..',
  '..kkkkyykkkk..',
  '..kwwwyywwwk..',
  '.kkwwwwwwwwkk.',
  '.kwwwwwwwwwwk.',
  'kkwwwwwwwwwwkk',
  'kkwwwwwwwwwwkk',
  'kkwwwwwwwwwwkk',
  '.kwwwwwwwwwwk.',
  '.kkwwwwwwwwkk.',
  '..kkkkkkkkkk..',
  '..yyy....yyy..',
];
// Ojitos chinitos: una rayita. Dormido, la rayita baja y se aclara.
const PIPU_SLEEP = PIPU.map((r, i) => (i === 2 ? '..kkkkkkkkkk..' : i === 3 ? '..kggkyykggk..' : r));

// Pistas del caso
const CLUES = {
  pelos: ['.o..o..o', 'oo.oo.oo', '.ooooOo.', '..oOoo..', '...oo...'],
  huellas: ['.k.k.k.', '.k.k.k.', '.......', '..kkk..', '.kkkkk.', '.kkkkk.', '..kkk..'],
  foto: ['wwwwwwwww', 'wsssssssw', 'wsskkkssw', 'wskkkkksw', 'wskkkkksw', 'wsksssksw', 'wsksssksw', 'wsssssssw', 'wwwwwwwww', 'wwwwwwwww'],
  babas: ['...qqqqqq...', '.qqQQqqqqqq.', 'qqqqqqqQQqqq', '.qqqqqqqqqq.'],
  envoltorio: ['p.......p', 'pp.ppp.pp', 'ppppwpppp', 'pppwwwppp', 'ppppwpppp', 'pp.ppp.pp', 'p.......p'],
  // Recibo de la tienda (9:14 pm), con el total en rosado y el borde rasgado.
  recibo: ['wwwwwww', 'wkwkkww', 'wwwwwww', 'wkkwkkw', 'wwwwwww', 'wkkkwkw', 'wwwwwww', 'wpppppw', 'w.w.w.w'],
  // Reloj de la cocina, parado a las 10:47 (horario casi en las 11, minutero en las 9 y pico).
  reloj: ['..kkkkk..', '.kwwkwwk.', 'kwwkwwwwk', 'kwwkwwwwk', 'kwkkrwwwk', 'kwwwwwwwk', 'kwwwwwwwk', '.kwwwwwk.', '..kkkkk..'],
  // Motitas de relleno blanco (la "autopsia" falsa).
  relleno: ['..ww.....', '.wwWw..w.', 'wwwwWw.ww', '.wWww.wWw', '..ww.wwww', '......ww.'],
  // Migas de gomita fluorescentes (solo con la linterna UV).
  migas: ['.L...P...', '...Y...L.', 'P.....Y..', '..L.P...P', '.Y...L...'],
  // Pluma gris de pingüino de peluche.
  pluma: ['......gG.', '.....gGGg', '....gGGg.', '...gGGg..', '..gGGg...', '.gGgg....', '.gg......', 'k........'],
  // Huellas reveladas con polvo: aleta palmeada (Pipu) y almohadillas de cocker (Arya).
  'huella-aleta': ['b...b...b', 'bb..b..bb', '.bbbbbbb.', '.bbbbbbb.', '..bbbbb..', '..bbbbb..', '...bbb...', '....b....'],
  'huella-cocker': ['..O.O..', '.O...O.', '.......', '..OOO..', '.OOOOO.', '.OOOOO.', '..O.O..'],
};
// Pedazo rasgado de la foto (el kind del mapa es 'foto'): se asoma algo naranja.
CLUES.foto = ['wwwwwwww', 'wssssssw', 'wsoosssw', 'wsooosw.', 'wssoow..', 'wsssw...', 'wssw....', 'www.....'];
const CLUE_PAL = {
  o: '#f08a3c', O: '#b8662e', k: '#4a3a5a', w: '#ffffff', s: '#5b6ea8', q: '#8fd3ff', Q: '#e6f6ff', p: '#ff5fa2',
  W: '#dcdbe6', g: '#8e93a6', G: '#d0d4de', r: '#ff4d6d', L: '#7dff6a', Y: '#fff35c', P: '#ff6ef2', b: '#2c3a7a',
};

// Mini-fuente de 3 x 5 para los números de las placas.
export const DIGITS_3X5 = [
  ['###', '#.#', '#.#', '#.#', '###'], ['.#.', '##.', '.#.', '.#.', '###'], ['###', '..#', '###', '#..', '###'],
  ['###', '..#', '.##', '..#', '###'], ['#.#', '#.#', '###', '..#', '..#'], ['###', '#..', '###', '..#', '###'],
  ['###', '#..', '###', '#.#', '###'], ['###', '..#', '.#.', '.#.', '.#.'], ['###', '#.#', '###', '#.#', '###'],
  ['###', '#.#', '###', '..#', '###'],
];
// Placa amarilla de evidencia (conito), 11 x 10. El número va en las filas 2-6.
const PLACA = [
  '...lyyyy...', '...lyyyy...', '..lyyyyyy..', '..lyyyyyy..', '..lyyyyyy..',
  '.lyyyyyyyy.', '.lyyyyyyyy.', '.lyyyyyyyy.', 'lyyyyyyyyyy', 'YYYYYYYYYYY',
];
function placaRows(n) {
  const rows = PLACA.map((r) => r.split(''));
  if (n > 0) {
    const ds = String(n).split('').map(Number);
    const wTot = ds.length * 4 - 1;
    let x0 = Math.floor((11 - wTot) / 2);
    for (const d of ds) {
      DIGITS_3X5[d].forEach((line, dy) => {
        for (let dx = 0; dx < 3; dx++) if (line[dx] === '#') rows[2 + dy][x0 + dx] = 'k';
      });
      x0 += 4;
    }
  }
  return rows.map((r) => r.join(''));
}
const PLACA_PAL = { y: '#ffd23f', Y: '#c79a00', l: '#fff3a6', k: '#2a1a1a' };

// Lupa: "aquí se puede examinar".
const LUPA = ['..kkk....', '.kwwwk...', 'kwWwwwk..', 'kwWwwwk..', 'kwwwwwk..', '.kwwwk...', '..kkkbb..', '......bb.', '.......bb'];
// Iconos de cartas: testimonio (globito con renglones), hecho (bombillo) y evidencia (bolsita).
const CARD_ICONS = {
  testimony: ['.wwwwwww.', 'wwwwwwwww', 'wkkkkkkww', 'wwwwwwwww', 'wkkkkwwww', '.wwwwwww.', '..ww.....', '.w.......'],
  fact: ['..yyy..', '.yYYyy.', 'yYyyyyy', 'yyyyyyy', 'yyyyyyy', '.yyyyy.', '..ggg..', '..GGG..', '...g...'],
  evidence: ['.rrrrrrr.', 'qqqqqqqqq', 'qQqqqqqqq', 'qQqqqqqqq', 'qqqwwwqqq', 'qqqwkwqqq', 'qqqwwwqqq', 'qqqqqqqqq', 'qqqqqqqqq'],
};
const CARD_PAL = { w: '#ffffff', k: '#7a4b8a', y: '#ffd23f', Y: '#fff7c2', g: '#9aa0b0', G: '#6a6680', r: '#ff4d6d', q: '#cfe9ff', Q: '#ffffff' };

// Marcas fluorescentes que solo se ven con la linterna UV.
const UV_MARKS = {
  paw: ['.u.u.u.', '.......', '..uuu..', '.uuUuu.', '.uuuuu.', '..u.u..'],
  arrow: ['.....u...', '.....uu..', 'uuuuuuUu.', 'uUUUUUUUu', 'uuuuuuUu.', '.....uu..', '.....u...'],
  arrowUp: ['...u...', '..uUu..', '.uuUuu.', 'uu.U.uu', 'u..U..u', '...U...', '...U...', '...U...', '...u...'],
  drip: ['.c.', '.c.', 'ccc', 'cCc', 'ccc', '.c.'],
};
const UV_PAL = { u: '#c99bff', U: '#f4e9ff', c: '#7dfcff', C: '#e6ffff' };

// Birrete y toga para la jueza Tiana (se pinta encima de su sprite, 14 x 18).
const TOGA = [
  '..............', '..............', '...kkkkkkkk...', '..kkkkkkkkkky.', '.....kkkk...y.', '............y.',
  '..............', '..............', '..............', '..............', '..............',
  '...kkkkkkkk...', '..kkkkwwkkkk..', '.fkkkkwwkkkkf.', '..kkkkkkkkkk..', '..kkkkkkkkkk..', '..kkk....kkk..', '..............',
];

// Dibujo con rectángulos (para muebles grandes): r(color, x, y, w, h).
function paint(w, h, fn) {
  const c = makeCanvas(w, h);
  const x = c.getContext('2d');
  const r = (col, px, py, pw = 1, ph = 1) => { x.fillStyle = col; x.fillRect(px, py, pw, ph); };
  fn(r, x);
  return { c, f: flip(c), w, h };
}
function ring(r, cx, cy, rad, col, fill) {
  for (let py = -rad; py <= rad; py++)
    for (let px = -rad; px <= rad; px++) {
      const d = Math.hypot(px, py);
      if (fill ? d <= rad + 0.3 : d <= rad + 0.3 && d > rad - 0.9) r(col, cx + px, cy + py);
    }
}

// Muebles que además son plataforma (se pisan): mesón, lavadora y cama.
// El sprite mide w x (surf + body): las filas 0..surf-1 son lo que va encima y
// la fila `surf` es la superficie que se pisa; `body` llega hasta el piso.
export const PLATFORM_FURNITURE = { counter: 8, washer: 8, bedbig: 12 };
export function platformFurniture(type, w, body) {
  const surf = PLATFORM_FURNITURE[type];
  const h = surf + body;
  const s = surf;
  let sp;
  if (type === 'counter') {
    sp = paint(w, h, (r) => {
      r('#bfe6ff', 4, s - 6, 6, 6); r('#ff8fbd', 4, s - 7, 6, 1); r('#c98f5a', 5, s - 3, 4, 2); // tarro de galletas
      const fx = Math.round(w * 0.62);
      r('#9aa0b0', fx, s - 7, 6, 2); r('#9aa0b0', fx, s - 7, 2, 7); // llave del agua
      r('#c9c3d6', 0, s, w, 3); r('#e6e1ef', 0, s, w, 1); r('#7f88a6', fx - 4, s + 1, 12, 1); // mesón y poceta
      r('#b8875a', 1, s + 3, w - 2, body - 5);
      const n = Math.max(1, Math.round((w - 2) / 12));
      const dw = (w - 2) / n;
      for (let i = 0; i < n; i++) {
        const dx = Math.round(1 + i * dw);
        r('#8a5a44', dx, s + 3, 1, body - 5);
        r('#c98f5a', dx + 2, s + 5, Math.round(dw) - 4, 1);
        r('#ffd23f', dx + Math.round(dw) - 3, s + 3 + Math.round((body - 5) / 2) - 1, 1, 2);
      }
      r('#8a5a44', w - 2, s + 3, 1, body - 5); r('#6e4535', 1, h - 2, w - 2, 2);
    });
  } else if (type === 'washer') {
    sp = paint(w, h, (r) => {
      r('#4d96ff', w - 9, s - 7, 5, 7); r('#ffffff', w - 8, s - 8, 3, 1); r('#ffd23f', w - 8, s - 5, 3, 2); // detergente
      r('#ff8fbd', 3, s - 2, 8, 2); r('#ffc2da', 3, s - 2, 8, 1); // ropita doblada
      r('#f1f0f6', 0, s, w, body - 1); r('#d6d4e2', 0, s, w, 6); r('#b5b2c4', w - 2, s, 2, body - 1);
      r('#ff5fa2', 3, s + 2, 2, 2); r('#52d273', 7, s + 2, 2, 2); r('#3b2244', w - 12, s + 1, 8, 3); r('#7dfcff', w - 11, s + 2, 2, 1);
      const rad = Math.max(3, Math.min(Math.floor(w / 2) - 3, Math.floor((body - 8) / 2) - 1));
      const cy = s + 6 + Math.floor((body - 7) / 2);
      ring(r, Math.floor(w / 2) - 1, cy, rad, '#9aa0b0', true); ring(r, Math.floor(w / 2) - 1, cy, rad - 2, '#5b6ea8', true);
      r('#bfe6ff', Math.floor(w / 2) - 3, cy - 2, 2, 2); r('#ff8fbd', Math.floor(w / 2) + rad - 3, cy + rad - 3, 3, 2); // una media asomada
      r('#5a5f6e', 1, h - 1, 3, 1); r('#5a5f6e', w - 4, h - 1, 3, 1);
    });
  } else {
    sp = paint(w, h, (r) => {
      r('#8a5a44', 0, 0, 5, h); r('#a8744a', 1, 1, 3, 1); r('#6e4535', 0, 0, 5, 1); // cabecero
      r('#8a5a44', w - 5, s - 4, 5, h - s + 4); r('#a8744a', w - 4, s - 3, 3, 1); // piecero
      r('#fff7ea', 6, s - 5, 11, 5); r('#ffe3ef', 8, s - 7, 9, 4); // dos almohadas
      r('#6f8fe0', 15, s - 2, w - 20, 2); r('#9fb4f0', 15, s - 2, w - 20, 1); // la cobija abultadita
      r('#6f8fe0', 5, s, w - 10, 5); r('#9fb4f0', 5, s, w - 10, 1);
      for (let i = 0; 19 + i * 6 < w - 6; i++) r('#fff3a6', 19 + i * 6, s + 2 + (i % 2), 1, 1);
      r('#ffffff', 5, s + 5, w - 10, Math.max(1, Math.min(4, body - 9)));
      const fy = s + 5 + Math.max(1, Math.min(4, body - 9));
      r('#a8744a', 5, fy, w - 10, 3); r('#6e4535', 6, fy + 3, 2, h - fy - 3); r('#6e4535', w - 8, fy + 3, 2, h - fy - 3);
    });
  }
  sp.surf = surf;
  return sp;
}

// Muebles de la casa (anclados abajo al centro). Solo decoración.
function buildFurniture() {
  return {
    counter: platformFurniture('counter', 48, 32),
    washer: platformFurniture('washer', 32, 32),
    bedbig: platformFurniture('bedbig', 64, 16),
    // El reloj se cayó: queda el clavito y la marca limpia en la pared.
    clock: paint(14, 16, (r) => {
      ring(r, 7, 9, 6, 'rgba(255,255,255,0.32)', false);
      ring(r, 7, 9, 5, 'rgba(255,255,255,0.12)', true);
      r('#4a3a5a', 6, 0, 2, 2); r('#9aa0b0', 7, 2, 1, 1);
    }),
    shelf: paint(34, 12, (r) => {
      const books = [['#ff5fa2', 9], ['#4d96ff', 11], ['#ffd23f', 8], ['#52d273', 10], ['#b06cff', 9]];
      books.forEach(([c, hh], i) => { r(c, 2 + i * 3, 12 - hh, 3, hh); r('rgba(255,255,255,0.4)', 2 + i * 3, 13 - hh, 1, 1); });
      r('#ff8fbd', 17, 4, 2, 8); r('#ff8fbd', 18, 3, 2, 1); // libro recostado
      r('#c9784e', 22, 7, 6, 5); r('#52d273', 23, 3, 1, 4); r('#52d273', 25, 2, 1, 5); r('#4fb873', 21, 4, 2, 1); r('#4fb873', 26, 3, 2, 1);
      r('#bfe6ff', 30, 6, 4, 6); r('#ffffff', 30, 5, 4, 1); r('#ff4d6d', 31, 9, 2, 2);
    }),
    labtable: paint(40, 30, (r) => {
      // microscopio
      r('#3b2244', 4, 12, 10, 2); r('#5a5f6e', 10, 2, 3, 10); r('#5a5f6e', 6, 0, 5, 3); r('#7f88a6', 7, 0, 3, 1);
      r('#9aa0b0', 7, 5, 3, 3); r('#9aa0b0', 5, 9, 8, 1); r('#ffffff', 7, 9, 2, 1);
      // frascos y tubos de ensayo
      r('#bfe6ff', 21, 5, 2, 4); r('#bfe6ff', 19, 9, 6, 5); r('#52d273', 19, 11, 6, 3); r('#ffffff', 20, 10, 1, 1);
      r('#a8744a', 28, 10, 10, 4);
      r('#ff5fa2', 29, 6, 2, 6); r('#ffd23f', 32, 7, 2, 5); r('#7dfcff', 35, 6, 2, 6);
      r('#e6e1ef', 0, 14, 40, 3); r('#ffffff', 0, 14, 40, 1);
      r('#6e4535', 2, 17, 2, 13); r('#6e4535', 36, 17, 2, 13); r('#a8744a', 2, 24, 36, 2);
      r('#c9a26e', 6, 20, 10, 4); r('#ff4d6d', 6, 21, 10, 1); // cajita de bolsas de evidencia
      r('#fff7ea', 22, 21, 7, 3); r('#7a4b8a', 23, 22, 5, 1);
    }),
    trash: paint(16, 20, (r) => {
      r('#5a5f6e', 6, 0, 4, 2); r('#9aa0b0', 0, 2, 16, 3); r('#c9c3d6', 0, 2, 16, 1);
      r('#7f88a6', 1, 5, 14, 15); r('#9aa0b0', 1, 5, 2, 15);
      for (const xx of [5, 8, 11]) r('#5a5f6e', xx, 6, 1, 13);
      r('#ffd23f', 12, 1, 3, 5); r('#c79a00', 13, 5, 1, 2); // cáscara de banano
      r('#fff7ea', 2, 0, 3, 2);
    }),
    window: paint(22, 24, (r) => {
      r('#fff7ea', 0, 0, 22, 22); r('#2c3a7a', 2, 2, 18, 18); r('#3b4a8f', 2, 2, 18, 6);
      r('#ffffff', 5, 4, 2, 2); r('#7d8fd0', 14, 4, 1, 3); r('#7d8fd0', 6, 12, 1, 3); r('#7d8fd0', 16, 13, 1, 3);
      r('#fff7ea', 10, 2, 2, 18); r('#fff7ea', 2, 10, 18, 2);
      r('#ff8fbd', 0, 0, 3, 20); r('#ff8fbd', 19, 0, 3, 20); r('#d95f95', 2, 0, 1, 20); r('#d95f95', 19, 0, 1, 20);
      r('#c9a26e', 0, 21, 22, 3); r('#e9c690', 0, 21, 22, 1);
    }),
    fridge: paint(22, 40, (r) => {
      r('#f1f0f6', 0, 0, 22, 39); r('#d6d4e2', 19, 0, 3, 39); r('#ffffff', 1, 1, 1, 37);
      r('#b5b2c4', 0, 14, 22, 1); r('#9aa0b0', 16, 5, 2, 6); r('#9aa0b0', 16, 18, 2, 10);
      r('#ff5fa2', 4, 4, 3, 3); r('#ffd23f', 9, 6, 3, 3);
      r('#fff7ea', 4, 20, 7, 8); r('#ff4d6d', 6, 22, 1, 1); r('#ff4d6d', 8, 22, 1, 1); r('#ff4d6d', 6, 23, 3, 1); r('#ff4d6d', 7, 24, 1, 1);
      r('#5a5f6e', 2, 39, 3, 1); r('#5a5f6e', 17, 39, 3, 1);
    }),
    // Tablero de herramientas de pared (40 x 32). La repisa de madera del mapa
    // le pasa por la mitad (filas 16-21): arriba las herramientas, abajo lo colgado.
    toolrack: paint(40, 32, (r) => {
      r('#c9a26e', 0, 0, 40, 32); r('#a8744a', 0, 0, 40, 1); r('#a8744a', 0, 31, 40, 1);
      for (let yy = 2; yy < 31; yy += 3) for (let xx = 2; xx < 40; xx += 3) r('#a8744a', xx, yy);
      r('#8a5a44', 5, 4, 2, 11); r('#5a5f6e', 3, 3, 6, 3); // martillo
      r('#9aa0b0', 13, 4, 2, 10); r('#9aa0b0', 12, 2, 4, 2); r('#9aa0b0', 12, 13, 4, 2); // llave
      r('#ffd23f', 18, 9, 2, 5); r('#9aa0b0', 19, 4, 1, 5); // destornillador
      r('#d6d4e2', 23, 5, 10, 4); r('#ff5fa2', 32, 3, 4, 7); r('#9aa0b0', 23, 9, 10, 1); // serrucho
      ring(r, 9, 26, 4, '#c98f5a', false); ring(r, 9, 26, 2, '#c98f5a', false); r('#5a5f6e', 9, 21, 1, 2); // rollo de cuerda
      r('#5a5f6e', 22, 22, 1, 2); r('#ff4d6d', 19, 24, 7, 4); r('#c9184a', 19, 24, 7, 1); r('#fff3a6', 26, 25, 1, 2); // linterna vieja
      r('#5a5f6e', 32, 22, 1, 3); r('#52d273', 30, 25, 5, 4); // regadera
    }),
  };
}

// Caja fuerte (28 x 20; el cuerpo va centrado, la puerta abierta queda a la izquierda).
function buildSafe() {
  const body = (r) => {
    r('#5a5f6e', 4, 0, 20, 20); r('#7f88a6', 5, 1, 18, 1); r('#7f88a6', 5, 1, 1, 18);
    r('#3a3d4a', 4, 19, 20, 1); r('#3a3d4a', 23, 0, 1, 20);
  };
  return {
    closed: paint(28, 20, (r) => {
      body(r);
      r('#6a7080', 7, 3, 14, 14);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r('#d6d4e2', 9 + i * 3, 7 + j * 3, 2, 2);
      r('#3b2244', 9, 4, 8, 2); r('#ff4d6d', 15, 4, 2, 1);
      r('#c9c3d6', 18, 9, 2, 6);
    }),
    open: paint(28, 20, (r) => {
      body(r);
      r('#1d1a2a', 7, 3, 14, 14); r('#3a3d4a', 7, 11, 14, 1);
      r('#ff5fa2', 9, 14, 5, 2); r('#ffd23f', 10, 14, 1, 1); // el paquete vacío
      r('#6a7080', 0, 2, 5, 17); r('#7f88a6', 0, 2, 1, 17); r('#d6d4e2', 2, 6, 2, 2); r('#d6d4e2', 2, 10, 2, 2);
      r('#52d273', 15, 4, 2, 1);
    }),
  };
}

// Puerta de la casa (16 x h). Cerrada: con su candadito; abierta: la hoja girada hacia adentro.
export function houseDoor(h, open) {
  const m = Math.floor(h / 2);
  return paint(16, h, (r) => {
    r('#5e382b', 0, 0, 16, h);
    if (open) {
      r('#1d1a2a', 2, 2, 12, h - 2); r('#2c2440', 6, 2, 8, h - 2);
      r('#a8744a', 2, 2, 4, h - 2); r('#8a5a44', 5, 2, 1, h - 2); r('#ffd23f', 4, m + 2, 1, 2);
      return;
    }
    r('#a8744a', 2, 2, 12, h - 2); r('#c98f5a', 2, 2, 12, 1);
    r('#8a5a44', 4, 5, 8, Math.max(4, m - 9)); r('#8a5a44', 4, m + 6, 8, Math.max(4, h - m - 10));
    r('#a8744a', 5, 6, 6, Math.max(2, m - 11)); r('#a8744a', 5, m + 7, 6, Math.max(2, h - m - 12));
    r('#ffd23f', 11, m + 1, 2, 2); r('#2a1a1a', 11, m + 4, 1, 2);
    r('#ffd23f', 10, m + 7, 4, 3); r('#c79a00', 11, m + 6, 2, 1); r('#2a1a1a', 11, m + 8, 1, 1); // candado
  });
}

// Mazo del juicio.
function buildGavel() {
  return paint(14, 14, (r) => {
    for (let i = 0; i < 7; i++) { r('#a8744a', 5 + i, 5 + i, 2, 2); }
    r('#6e4535', 0, 1, 10, 6); r('#8a5a44', 1, 1, 8, 5); r('#a8744a', 1, 1, 8, 1);
    r('#ffd23f', 2, 1, 1, 5); r('#ffd23f', 7, 1, 1, 5);
  });
}
const PAPER = ['wwwwwww', 'wkkwkkw', 'wwwwwww', 'wkkkkww', 'wwwwwww', 'wwkwkww', 'wwwkwww', 'wwwwwww'];

// Nivel 3: los pedacitos de ella
const PIECES = {
  // paleta de pintora con sus colores
  paleta: [
    '...WWWWWW...',
    '.WWwwwwwwWW.',
    'Wwrrwwyywwww',
    'Wwrrwwyywbbw',
    'Www..wwwwbbW',
    'Www..wwggwwW',
    'Wwwwwwwggwpw',
    '.Wwwwwwwwppw',
    '..WWWwwwwwW.',
    '.....WWWWW..',
  ],
  // disco de jazz
  jazz: [
    '...kkkkk...',
    '..kKkkkkk..',
    '.kKkkkkkkk.',
    'kKkkrrrkkkk',
    'kkkrrrrrkkk',
    'kkkrrkrrkkk',
    'kkkrrrrrkkk',
    'kkkkrrrkkKk',
    '.kkkkkkkKk.',
    '..kkkkkKk..',
    '...kkkkk...',
  ],
  // bola de disco colgando de su cordelito, con espejitos y un brillo
  baile: [
    '.....k.....',
    '.....k.....',
    '...WwWwW...',
    '..wWpWwWw..',
    '.WwWwWpWwW.',
    '.wWwWwWwWw.',
    '.WpWwWwWwW.',
    '.wWwWwWpWw.',
    '..wWwWwWw..',
    '...WwWwW...',
  ],
  // audífonos
  musica: [
    '...kkkkk...',
    '..k.....k..',
    '.k.......k.',
    '.k.......k.',
    'k.........k',
    'k.........k',
    'pp.......pp',
    'pPp.....pPp',
    'pPp.....pPp',
    'pp.......pp',
  ],
  // caballete con un lienzo en blanco
  lienzo: [
    '.....bb.....',
    '.bbbbbbbbbb.',
    '.bwwwwwwwwb.',
    '.bwwwwwwwwb.',
    '.bwwwwwwwwb.',
    '.bwwwwwwwwb.',
    '.bwwwwwwwwb.',
    '.bwwwwwwwwb.',
    '.bbbbbbbbbb.',
    '...b.bb.b...',
    '..b..bb..b..',
    '.b...bb...b.',
  ],
};
const PIECE_PAL = {
  W: '#b8875a', w: '#f3d9b1', r: '#ff4d6d', y: '#ffd60a', b: '#a8744a', g: '#52d273',
  k: '#2c2836', K: '#6a6680', p: '#ff5fa2', P: '#ffb3d1',
};
const PIECE_OWN = {
  jazz: { r: '#ffc83d' },
  baile: { W: '#7f88a6', w: '#e3e8f4', p: '#ff6fb0', k: '#5a5f6e' },
  musica: { k: '#3a3743' },
  lienzo: { w: '#fffdf6' },
  paleta: { b: '#4d96ff', p: '#b06cff' },
};
const DROP = ['..o..', '.ooo.', '.loo.', 'olooo', 'ooooo', '.ooo.'];
const RAIN_CLOUD = ['...ccc...', '.ccCCCcc.', 'cCCCCCCCc', '.ccccccc.'];
const ENVELOPE = ['EEEEEEEEE', 'EeEeeeEeE', 'EeeEeEeeE', 'EeeeReeeE', 'EeeeeeeeE', 'EEEEEEEEE'];
const ZZZ = ['zzz', '.z.', 'zzz'];
const NOTE = ['..n', '..n', 'nnn', 'nn.'];

// Silueta de tiza: el contorno de Pipu, acostado.
function chalkOutline(rows) {
  const h = rows.length, w = rows[0].length;
  const c = makeCanvas(h + 2, w + 2); // girado 90°
  const x = c.getContext('2d');
  const on = (px, py) => py >= 0 && py < h && px >= 0 && px < w && rows[py][px] !== '.';
  x.fillStyle = '#ffffff';
  for (let py = -1; py <= h; py++)
    for (let px = -1; px <= w; px++) {
      if (on(px, py)) continue;
      if ((on(px + 1, py) || on(px - 1, py) || on(px, py + 1) || on(px, py - 1)) && (px + py) % 3 !== 0) x.fillRect(py + 1, w - px, 1, 1);
    }
  return c;
}

// Manchas redondeadas con luz y sombra (árboles, arbustos, nubes).
function blob(circles, pal, seed = 1) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [cx, cy, r] of circles) {
    x0 = Math.min(x0, cx - r); y0 = Math.min(y0, cy - r);
    x1 = Math.max(x1, cx + r); y1 = Math.max(y1, cy + r);
  }
  const w = Math.ceil(x1 - x0) + 1;
  const h = Math.ceil(y1 - y0) + 1;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const inside = (x, y, grow = 0) => circles.some(([cx, cy, r]) => (x - cx) ** 2 + (y - cy) ** 2 <= (r + grow) ** 2);
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const x = px + x0, y = py + y0;
      if (!inside(x, y)) continue;
      const n = Math.sin((px + seed * 7) * 12.9898 + py * 78.233) * 43758.5453;
      const rnd = n - Math.floor(n);
      let col = pal.mid;
      if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y + 1) || !inside(x, y - 1)) col = pal.edge;
      else if (!inside(x + 2, y + 3)) col = pal.dark;
      else if (inside(x + 3, y + 4, -3) && !inside(x - 3, y - 4, -1)) col = pal.light;
      else if (rnd > 0.94 && pal.dot) col = pal.dot;
      ctx.fillStyle = col;
      ctx.fillRect(px, py, 1, 1);
    }
  }
  return c;
}

function tree(variant) {
  const pal = variant === 0
    ? { mid: '#ff9fc6', light: '#ffd0e4', dark: '#e672a4', edge: '#c9578c', dot: '#ffe8f2' }
    : { mid: '#8fdcae', light: '#c5f3d3', dark: '#62c08d', edge: '#46a676', dot: '#ffd0e4' };
  const top = blob([[20, 14, 12], [10, 20, 9], [30, 20, 10], [20, 24, 11], [14, 10, 7], [27, 11, 7]], pal, variant + 2);
  const c = makeCanvas(top.width, top.height + 18);
  const x = c.getContext('2d');
  const tx = (top.width >> 1) - 3;
  for (let y = 0; y < 26; y++) {
    const yy = c.height - 26 + y;
    x.fillStyle = '#8a5a44'; x.fillRect(tx, yy, 6, 1);
    x.fillStyle = '#6e4535'; x.fillRect(tx + 4, yy, 2, 1);
    x.fillStyle = '#a87458'; x.fillRect(tx + 1, yy, 1, 1);
  }
  x.fillStyle = '#6e4535'; x.fillRect(tx - 1, c.height - 2, 8, 2);
  x.drawImage(top, 0, 0);
  return c;
}

function bush(variant) {
  const pal = { mid: '#6fcf7f', light: '#a6eca0', dark: '#4fb873', edge: '#3d9c62', dot: variant ? '#ff8fb8' : '#fff3a6' };
  const b = blob(variant ? [[8, 9, 7], [18, 7, 8], [28, 10, 6]] : [[7, 8, 6], [16, 7, 7]], pal, variant + 9);
  const c = makeCanvas(b.width, b.height - 4);
  c.getContext('2d').drawImage(b, 0, 0);
  return c;
}

function cloud(i) {
  const shapes = [
    [[10, 10, 7], [20, 8, 9], [31, 11, 6]],
    [[8, 8, 6], [17, 7, 7], [25, 9, 5]],
    [[12, 12, 9], [26, 9, 11], [40, 13, 8], [52, 14, 5]],
  ];
  const b = blob(shapes[i], { mid: '#ffffff', light: '#ffffff', dark: '#e3eeff', edge: '#f1f6ff' }, i);
  const c = makeCanvas(b.width, b.height - 5);
  c.getContext('2d').drawImage(b, 0, 0);
  return c;
}

function glow(r) {
  const c = makeCanvas(r * 2 + 1, r * 2 + 1);
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff';
  for (let py = 0; py <= r * 2; py++)
    for (let px = 0; px <= r * 2; px++) {
      const d = Math.hypot(px - r, py - r);
      if (d <= r && (d < r - 3 || (px + py) % 2 === 0)) x.fillRect(px, py, 1, 1);
    }
  return c;
}

// ------------------------------------------------------------------
export function buildSprites(config) {
  const h = config.her;
  const herPal = {
    h: h.hairDark, H: h.hair, o: h.hairLight, s: h.skin, S: h.skinShade,
    y: h.top, Y: h.topShine, g: h.gold, v: h.pants, V: h.pantsShade, w: h.shoes, p: h.soles,
  };
  const herLegsPal = { ...herPal, s: h.pants }; // las piernas van con pantalón
  const facePal = { k: '#2a1a1a', w: '#ffffff', m: '#8c2f3a', b: '#f58a9a', r: '#ff6f8f', p: '#ff3d6e', s: h.skin, t: '#8fd3ff' };
  const m = config.him;
  const himPal = {
    k: m.hair, K: m.hairLight, t: m.skin, T: m.skinShade, j: m.shirt, J: m.shirtShade,
    w: m.shirt, g: m.watch, n: m.pants, N: m.pantsShade, r: m.shoes, W: m.soles,
  };
  const himFacePal = { k: '#1c1216', w: '#ffffff', m: '#6e2430', b: '#e8756f', q: '#8fd3ff' };

  const shiftTop = (rows, n) => rows.map((r, i) => (i < n ? '.' + r.slice(0, -1) : r));
  const flowers = [];
  for (const shape of [FLOWER_A, FLOWER_B]) {
    for (const col of FLOWER_COLORS) {
      const pal = { p: col, y: col === '#ffd75e' ? '#ff9f1c' : '#ffd75e', g: '#4fb873' };
      flowers.push([fromRows('flower', shape, pal), fromRows('flower2', shiftTop(shape, 3), pal)]);
    }
  }

  const A = config.arya, C = config.chif, Ti = config.tiana, Pi = config.pipu;
  const pipuPal = { k: Pi.body, w: Pi.belly, y: Pi.beak, e: Pi.eyes, g: Pi.closedEyes };
  const arya = mapRows('arya', ARYA, { a: A.coat, e: A.ears, w: A.light, k: '#2a1a1a', n: A.nose });
  const tiana = fromRows('tiana', TIANA, { b: Ti.pajama, B: Ti.pajamaShade, p: Ti.earInside, w: Ti.wool, f: Ti.face, k: '#2a1a1a', m: '#d9788a' });
  const toga = fromRows('toga', TOGA, { k: '#2a1a2e', w: '#ffffff', y: '#ffd23f', f: Ti.face });

  // La foto armada (24 x 20): de noche, borrosa, una colita y orejas largas
  // naranjas... con algo gris en la boca. Se puede cortar en 4 pedazos de 12 x 10.
  const photo = paint(24, 20, (r, x) => {
    r('#ffffff', 0, 0, 24, 20);
    r('#2c3a7a', 1, 1, 22, 18); r('#3b4a8f', 1, 1, 22, 6); r('#4a3a5a', 1, 17, 22, 2);
    r('#ffffff', 18, 3, 2, 2);
    x.drawImage(arya.stand.c, 1, 5);
    r(Pi.body, 18, 8, 4, 5); r(Pi.belly, 19, 9, 2, 3); r(Pi.beak, 22, 9, 1, 1); // Pipu en la boca
    for (let i = 0; i < 26; i++) r('rgba(255,255,255,0.12)', 1 + Math.floor(Math.abs(Math.sin(i * 12.9)) * 22), 1 + Math.floor(Math.abs(Math.sin(i * 78.2)) * 18));
  });

  return {
    arya,
    photo,
    placas: Array.from({ length: 21 }, (_, n) => fromRows(`placa${n}`, placaRows(n), PLACA_PAL)),
    lupa: fromRows('lupa', LUPA, { k: '#3b2244', w: '#bfe6ff', W: '#ffffff', b: '#a8744a' }),
    cardIcons: mapRows('cardIcon', CARD_ICONS, CARD_PAL),
    uvMarks: { ...mapRows('uv', UV_MARKS, UV_PAL), arrowDown: fromRows('uv.arrowDown', [...UV_MARKS.arrowUp].reverse(), UV_PAL) },
    furniture: buildFurniture(),
    safe: buildSafe(),
    door: { closed: houseDoor(48, false), open: houseDoor(48, true) },
    gavel: buildGavel(),
    toga,
    tianaJudge: paint(14, 18, (r, x) => { x.drawImage(tiana.c, 0, 0); x.drawImage(toga.c, 0, 0); }),
    chif: fromRows('chif', CHIF, { o: C.coat, w: C.light, b: C.dark, k: '#2a1a1a', n: C.nose }),
    chifWag: fromRows('chifWag', CHIF_WAG, { o: C.coat, w: C.light, b: C.dark, k: '#2a1a1a', n: C.nose }),
    talk: fromRows('talk', TALK, { w: '#ffffff', k: '#3b2244' }),
    tiana,
    carino: fromRows('carino', CARINO, { b: config.carino.fur, B: config.carino.shade, w: '#ffffff', c: config.carino.cloud, d: config.carino.cloud, n: config.carino.nose, k: '#22305a', m: '#22305a' }),
    pipu: { awake: fromRows('pipu', PIPU, pipuPal), sleep: fromRows('pipuSleep', PIPU_SLEEP, pipuPal) },
    chalk: chalkOutline(PIPU),
    clues: mapRows('clue', CLUES, CLUE_PAL),
    clueGhost: mapRows('clueGhost', CLUES, Object.fromEntries(Object.keys(CLUE_PAL).map((k) => [k, '#5b4a6b']))),
    zzz: fromRows('zzz', ZZZ, { z: '#ffffff' }),
    paper: fromRows('paper', PAPER, { w: '#fff7ea', k: '#7a4b8a' }),
    // La sombra: su misma silueta, toda oscura
    shadow: (() => {
      const dark = Object.fromEntries(Object.keys(himPal).map((k) => [k, '#15122e']));
      return { head: fromRows('shadow.head', HIM_HEAD, dark), torso: mapRows('shadow.torso', HIM_TORSO, dark), legs: mapRows('shadow.legs', HIM_LEGS, dark) };
    })(),
    note: fromRows('note', NOTE, { n: '#ffffff' }),
    pieces: Object.fromEntries(Object.entries(PIECES).map(([k, rows]) => [k, fromRows(`piece.${k}`, rows, { ...PIECE_PAL, ...PIECE_OWN[k] })])),
    pieceGhost: mapRows('pieceGhost', PIECES, Object.fromEntries(Object.keys(PIECE_PAL).map((k) => [k, '#5b4a6b']))),
    drops: GOMITA_COLORS.map((c, i) => fromRows(`drop${i}`, DROP, { o: c.o, l: c.l })),
    rainCloud: fromRows('rainCloud', RAIN_CLOUD, { c: '#7d7a8a', C: '#a7a4b3' }),
    envelope: fromRows('envelope', ENVELOPE, { e: '#fff7ea', E: '#c9a26e', R: '#ff4d6d' }),
    her: {
      head: fromRows('her.head', HER_HEAD, herPal),
      faces: HER_FACES.map((f, i) => fromRows(`her.face${i}`, f, facePal)),
      facesTiempo: HER_FACES_TIEMPO.map((f, i) => fromRows(`her.faceT${i}`, f, facePal)),
      blink: fromRows('her.blink', HER_BLINK, facePal),
      torso: mapRows('her.torso', HER_TORSO, herPal),
      legs: mapRows('her.legs', HER_LEGS, herLegsPal),
    },
    him: {
      head: fromRows('him.head', HIM_HEAD, himPal),
      faces: mapRows('him.face', HIM_FACES, himFacePal),
      torso: mapRows('him.torso', HIM_TORSO, himPal),
      legs: mapRows('him.legs', HIM_LEGS, himPal),
    },
    bag: fromRows('bag', BAG, { w: '#ffffff', p: '#ff5fa2', P: '#ffe3ef', r: '#ff4d6d', y: '#ffc300', g: '#52d273' }),
    gomitas: GOMITA_COLORS.map((c, i) => fromRows(`gomita${i}`, GOMITA, { ...c, k: '#3a1830' })),
    gomitaGhost: fromRows('gomitaGhost', GOMITA, { o: '#5b4a6b', l: '#6b5a7b', d: '#4a3a5a', k: '#4a3a5a' }),
    hearts: HEART_COLORS.map((c) => fromRows('heart', HEART, { r: c, w: '#ffffff' })),
    heartsSmall: HEART_COLORS.map((c) => fromRows('heartS', HEART_SMALL, { r: c })),
    heartBig: fromRows('heartBig', HEART_BIG, { r: '#ff4d6d', w: '#ffffff' }),
    spring: [
      fromRows('spring', SPRING, { r: '#ff6f91', R: '#d94f76', w: '#ffffff', c: '#fff1d6', C: '#e8cfa6', k: '#5a3a4a' }),
      fromRows('springDown', [...SPRING.slice(0, 7), SPRING[8], SPRING[11]], { r: '#ff6f91', R: '#d94f76', w: '#ffffff', c: '#fff1d6', C: '#e8cfa6', k: '#5a3a4a' }),
    ],
    sign: fromRows('sign', SIGN, { b: '#7a4b3a', B: '#5e382b', L: '#e9b887', w: '#ffffff' }),
    flowers,
    tuft: fromRows('tuft', TUFT, { g: '#4fb873', G: '#86db8f' }),
    anger: fromRows('anger', ANGER, { r: '#ff3b3b' }),
    butterflies: ['#ffffff', '#ffd75e', '#ff8fb8'].map((c) => BUTTERFLY.map((f) => fromRows('butterfly', f, { b: c, k: '#5a3a4a' }))),
    trees: [tree(0), tree(1)],
    bushes: [bush(0), bush(1)],
    clouds: [cloud(0), cloud(1), cloud(2)],
    glow: [glow(9), glow(11)],
  };
}
