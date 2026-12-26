// Autómata: vagones de cobre con engranajes que giran, ojo de lente y llave.
const cuerpo = (d) => [
  '................',
  d[0],
  d[1],
  '..aaaaaaaaaaaaa.',
  '..aAAaaaaaaAAaa.',
  '..aAAabbbbaAAaa.',
  '11.aabbBBbbaaa.1',
  'aaaaabBEEBbaaaaa',
];
// `l` es la llave de cuerda; el eje se alarga 6 px hasta el último vagón.
const cola = (d, l) => [
  l[0],
  l[1],
  l[2],
  `${l[3]}aaaaaaaaaaaaa.`,
  `${l[4]}aAAaaaaaaAAaa.`,
  `${l[5]}aAAabbbbaAAaa.`,
  `${l[6]}.aabbBBbbaaa.1`,
  `${l[7]}aaabBEEBbaaaaa`,
].map((f, i) => (i === 1 ? f.slice(0, 22) + d[0] : i === 2 ? f.slice(0, 22) + d[1] : f));
const llaves = [
  ['......................................', '......................................', '..bbbb................................', '.bbbbbb.................', '.bb..bbb................', '.bbb..bb................', '..bbbbbbbbbbbbbaaaaaa111', '....bbbbbbbbbbbaaaaaaaaa'],
  ['......................................', '......................................', '......................................', '........................', '..bbbb..................', '.bbbbbbb................', '.bb..bbbbbbbbbbaaaaaa111', '..bbbbbbbbbbbbbaaaaaaaaa'],
  ['......................................', '......................................', '......................................', '........................', '........................', '........................', '.bbbbbbbbbbbbbbaaaaaa111', '.bbbbbbbbbbbbbbaaaaaaaaa'],
  ['......................................', '......................................', '......................................', '........................', '..bbbb..................', '.bbbbbbb................', '.bb..bbbbbbbbbbaaaaaa111', '..bbbbbbbbbbbbbaaaaaaaaa'],
];
const dientes = [
  ['....bb..bb..bb..', '...bbbbbbbbbbb..'],
  ['...bb..bb..bb...', '...bbbbbbbbbbb..'],
];
export default {
  id: 'bronce',
  contorno: '#33191c',
  msCuadro: 120,
  parpado: 'b',
  rampas: {
    a: ['#6e3226', '#9c4e34', '#cf7a4e', '#f0a878', '#ffd8b0'],
    b: ['#1f5a52', '#2f8472', '#56b795', '#93dfb6', '#d8ffe2'],
  },
  planos: { E: '#f4ffd0' },
  cuerpo: [0, 1, 0, 1].map((i) => cuerpo(dientes[i])),
  cola: [0, 1, 2, 3].map((i) => cola(dientes[i % 2], llaves[i])),
  cabeza: [
    '',
    '',
    '....bb..bb',
    '...bbbbbbbb',
    '..aaaaaaaaaaaaaa',
    '..aAAaaaaaaaaaaaaa',
    '..aAAaaabbbbbbaaaaaa',
    '..aaaaabbbbbbbbaaAAa',
    '..aabbbbbWWWWWbbaAAaa',
    '..aaaaabbWWWWWWbaaaaa',
    '..aabbbbWWWWNNNbaaa1a',
    '..aaaaabWWWWNNNbaaaaa',
  ],
  gestos: {
    parpadeo: [[8, 9, 'bbbbb'], [9, 9, 'bbbbbb'], [10, 8, 'bbbbbbb'], [11, 8, 'NNNNNNN']],
    ko: [[8, 9, 'NWWWN'], [9, 9, 'WNWWNW'], [10, 8, 'WWWNNWW'], [11, 8, 'WWWNNWW']],
    boca: [[7, 20, 'aa'], [8, 19, 'aaa'], [9, 18, 'aaaa'], [10, 17, 'MM..'], [11, 17, 'MM..']],
    gesto: [[8, 9, 'EEEEE'], [9, 9, 'EEEEEE'], [10, 8, 'EEEEEEE'], [11, 8, 'EEEEEEE']],
  },
};
