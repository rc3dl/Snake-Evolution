// Leviatán: anguila de fosa con aletas que ondean, luces propias y señuelo.
const cuerpo = (f) => [
  '................',
  f[0],
  f[1],
  'aaaaaaaaaaaaaaaa',
  'aaaaaaaaaaaaaaaa',
  'aaaaaEEaaaaaaaaa',
  'aaaaaEEaaaabbbaa',
  'bbaaaaaaabbbbbbb',
];
const cola = (f) => [
  f[0],
  f[1],
  f[2],
  f[3],
  '...bbbbbbb................aaaaaaaaaaaa',
  '......bbbbbbb.aaaaaaaaaaaaaEEaaaaaaaaa',
  '.........bbbbaaaaaaaaaaaaaaEEaaaabbbaa',
  '...........baaaaaaaaaaabbbaaaaabbbbbbb',
];
export default {
  id: 'abismo',
  contorno: '#d9982f',
  msCuadro: 180,
  parpado: 'A',
  rampas: {
    a: ['#1d1a3c', '#2b2756', '#3e3a78', '#5a56a0', '#8783cc'],
    b: ['#7a4a14', '#b87a22', '#efb440', '#ffdb78', '#fff4c4'],
  },
  planos: { E: '#ffe9a0', F: '#ffffff', G: '#ffc857' },
  cuerpo: [
    cuerpo(['....bbbb........', '..bbbbbbbbb.....']),
    cuerpo(['......bbbb......', '...bbbbbbbbbb...']),
  ],
  cola: [
    cola(['......................................', 'bb....................................', 'bbbbb......................bbbb.......', '.bbbbbbb.................bbbbbbbbaaaaa']),
    cola(['......................................', '......................................', 'bbbbbb......................bbbbb.....', '..bbbbbbb................bbbbbbbbaaaaa']),
  ],
  cabeza: [
    '',
    '...bb',
    '..bbbbbb',
    '....bbbaaaaaaaa',
    '.....aaaaaaaaaaaaa',
    '...aaaaaaaaFFFaaaaaa',
    '...aaaaEaaFFNNFaaaaaa',
    '..aaaaaaaaFFNNFaaaaaa',
    '..aaaaaaEaaFFFaaaaaaaF',
    '..aaabaaaaaaaaaaaaaaa',
    '..abbbbaaaabbbbbbbaaaEE',
    '..bbbbbbbbbbbb..bbbbGEFF',
  ],
  gestos: {
    parpadeo: [[5, 11, 'aaa'], [6, 10, 'aaaaa'], [7, 10, 'NNNNN'], [8, 11, 'aaa']],
    ko: [[5, 11, 'NFN'], [6, 10, 'FFNFF'], [7, 10, 'FNFNF']],
    boca: [[6, 19, 'aaa'], [7, 19, 'aaaa'], [8, 18, 'aaFaF'], [9, 17, 'MMM..'], [10, 16, 'MMMM...'], [11, 16, 'MM......']],
    gesto: [[9, 22, 'G'], [10, 21, 'EEE'], [11, 20, 'GFFFG']],
  },
};
