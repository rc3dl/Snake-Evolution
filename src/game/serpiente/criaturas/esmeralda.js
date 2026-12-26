// Guardiana: cría de la serpiente del campamento. Corona y rombos de oro.
export default {
  id: 'esmeralda',
  contorno: '#0d3b2c',
  rampas: {
    a: ['#0f5a41', '#17834c', '#2fb35a', '#5fdc6f', '#a6f58c'],
    b: ['#8a4a12', '#c97a1c', '#f5b13a', '#ffd35c', '#fff0a8'],
  },
  // Ojos ámbar de pupila vertical, como los de la guardiana.
  planos: { W: '#ffe98a' },
  cuerpo: [[
    '................',
    '................',
    '................',
    'aaaaaaa11aaaaaaa',
    'aaaaaa1bb1aaaaaa',
    'aaaa1bbbbbb1aaaa',
    'aa1bbbbBBbbbb1aa',
    'a1bbbbBBBBbbbb1a',
  ]],
  cola: [[
    '......................................',
    '......................................',
    '......................................',
    '................................aaaaaa',
    '........................aaaaaaaaaaaaaa',
    '................aaaaaaaaaaaaaaa1bb1aaa',
    '.........bb11aaaaaaaaaaaaaaaaa1bbbb1aa',
    '..bbbbbbbbbbb1aaaaaaaaaaaaaaa1bbBBbb1a',
  ]],
  cabeza: [
    '',
    '',
    '',
    '.......aaaaaa',
    '.....aaaaaaaaaa',
    '..bb.aaaaaaWWWWa',
    '..bbbaaaaaWWWNNWa',
    '...bbbaaaaWWWNNWaaa',
    '.bbbbbbaaaaWWWWaaaaa',
    '..bbbbbbaaaaaaaaaa1aa',
    '.bbbbbBBbaaabbaaaaaaa',
    'bbbbbBBBBbabbBbaaaaaa',
  ],
  gestos: {
    boca: [[8, 18, 'aaa'], [9, 17, 'aaaa'], [10, 17, 'MMa.'], [11, 15, 'MLL....']],
    gesto: [[11, 21, 'LLLL'], [10, 25, 'L']],
  },
};
