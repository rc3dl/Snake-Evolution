// El enemigo móvil, uno por bioma. Mira a la derecha; se gira con su marcha.
// Los cinco comparten dos señas de peligro: lomo rojo y púas o pinzas.
// Lienzo de 24×24 centrado en la casilla: el cuerpo la llena y solo asoman púas.
import { completar, pieza, hornearFigura, lienzoDe, cod } from './serpientePixel.js';

export const LADO_ENEMIGO = 24;
const ROJO = ['#6e1a1c', '#a82c24', '#e4513a', '#ff8260', '#ffc4a0'];

export const ENEMIGOS = {
  // Erizo de zarza: bola de espinas con hocico.
  pradera: {
    id: 'erizo', contorno: '#33131a', rampas: { a: ROJO, b: ['#5a4630', '#86693f', '#b89558', '#e0c283', '#fff0c0'], c: ['#1f5a34', '#2f8044', '#58b058', '#90d878', '#d0f8a8'] },
    base: [
      '',
      '',
      '......a..a..a',
      '...a..aa.aa.aa',
      '...aa.aaaaaaaa.a',
      '....aaaacaaaaaaa',
      '..a.aaaaacaaaaabbb',
      '..aaaaaaaaaaaabWNbb',
      '...aaaacaaaaaabWNbbb',
      '.a.aaaaacaaaaabbbbbbb',
      '.aaaaaaaaaaacabbbbbbbN',
      '...aaaacaaaaaabbbbbbNN',
    ],
    pasos: [
      [[2, 14, 'bb'], [3, 15, 'bb']],
      [[2, 13, 'bb']],
      [[2, 11, 'bb'], [1, 6, 'a..a..a']],
      [[2, 13, 'bb']],
    ],
    aviso: [[7, 15, 'WW'], [8, 15, 'NN'], [1, 5, 'a..a..a'], [6, 1, 'a'], [10, 0, 'a']],
  },
  // Ciervo volante: élitros rojos y dos pinzas enormes.
  raigambre: {
    id: 'escarabajo', contorno: '#2a0f16', rampas: { a: ROJO, b: ['#3d2438', '#5e3a50', '#8a5a70', '#bb8896', '#ecc4c0'], c: ['#3d2438', '#7a4c40', '#b87c50', '#e4b070', '#ffe0a8'] },
    base: [
      '',
      '',
      '',
      '.................ccc',
      '.....aaaaaa....cccccc',
      '...aaaaaaaaa.bbcc..cc',
      '..aaaaaaaaaabbbbcc..cc',
      '..aaaaAAaaa1bWWbbc..c',
      '.aaaaaAAaaa1bWNbbcc',
      '.aaaaaaaaaa1bbbbbb',
      '.aaaaaaaaaa1bbbbbb',
      '.11111111111bbbbbb',
    ],
    pasos: [
      [[2, 4, 'b...b...b'], [3, 5, 'b..b....b'], [4, 13, 'b']],
      [[2, 5, 'b..b...b'], [3, 6, 'b.b...b'], [4, 13, 'b']],
      [[2, 6, 'b.b...b'], [3, 6, 'b.b...b'], [4, 13, 'b']],
      [[2, 5, 'b..b...b'], [3, 6, 'b.b...b'], [4, 13, 'b']],
    ],
    aviso: [[2, 17, 'cccc'], [3, 15, 'ccccccc'], [4, 15, 'ccc..cc'], [7, 13, 'WW'], [8, 13, 'WW'], [2, 5, 'b..b...b'], [3, 6, 'b.b...b']],
  },
  // Cangrejo de cisterna: caparazón con percebes y dos pinzas.
  cisterna: {
    id: 'cangrejo', contorno: '#2e1020', rampas: { a: ROJO, b: ['#7a4a52', '#b07870', '#e2b098', '#fbdcc0', '#fff6e4'] },
    base: [
      '',
      '..............aaaa',
      '.............aaaaaaa',
      '......aaa....aaa..aa',
      '....aaaaaaa..aaa...a',
      '...aaaaaaaaaaaa..aa',
      '..aaabbaaaaaaa.aaaa',
      '..aaabbaaaaaaaaaa',
      '..aaaaaaaaaaaaaWN',
      '..aaaaaaabbaaaaWN',
      '..aaaaaaabbaaaaa',
      '...aaaaaaaaaaaaab',
    ],
    pasos: [
      [[1, 3, 'aa'], [2, 4, 'aa'], [2, 8, 'aa'], [3, 5, 'a']],
      [[1, 5, 'aa'], [2, 5, 'aa'], [2, 9, 'a']],
      [[1, 6, 'aa'], [2, 6, 'a'], [1, 10, 'a'], [2, 9, 'aa']],
      [[1, 5, 'aa'], [2, 5, 'aa'], [2, 9, 'a']],
    ],
    aviso: [[1, 5, 'aa'], [2, 5, 'aa'], [2, 9, 'a'], [0, 14, 'aaaaa'], [1, 13, 'aaaaaaa'], [2, 13, 'aaa..aa'], [3, 13, 'aaa...a'], [4, 13, 'aaa..aa'], [8, 15, 'WWN'], [9, 15, 'WWN']],
  },
  // Araña del osario: lleva una calavera por caparazón.
  osario: {
    id: 'arana', contorno: '#2a1018', rampas: { a: ROJO, b: ['#6e5a4a', '#a89274', '#dcc8a4', '#f6e8cc', '#ffffff'] },
    planos: { E: '#ffe27a' },
    base: [
      '',
      '',
      '',
      '',
      '.....bbbbb',
      '...bbbbbbbb.aaa',
      '..bbbbNNNbbaaaaa',
      '..bbbNNNNbbaaaaEa',
      '..bbbNNNbbbaaaEaaa',
      '..bbbbbbbbbaaaaaaaa',
      '..bbbbbbNNbaaaaaaa.a',
      '...bbbbbNbbaaaaaaa',
    ],
    pasos: [
      [[0, 2, 'a......a...a'], [1, 2, 'aa.....aa..aa'], [2, 3, 'aa.....aa.aa.a'], [3, 5, 'aa....aaaa.aa'], [4, 10, 'aaaa']],
      [[0, 4, 'a.....a....a'], [1, 4, 'aa....aa..aa'], [2, 5, 'aa....aa.aa.aa'], [3, 6, 'aa...aaaa.aa'], [4, 10, 'aaaa']],
      [[0, 6, 'a....a......a'], [1, 5, 'aa...aa....aa'], [2, 6, 'aa...aa..aa.a'], [3, 7, 'aa..aaaaa.aa'], [4, 10, 'aaaa']],
      [[0, 4, 'a.....a....a'], [1, 4, 'aa....aa..aa'], [2, 5, 'aa....aa.aa.aa'], [3, 6, 'aa...aaaa.aa'], [4, 10, 'aaaa']],
    ],
    aviso: [[1, 3, 'a.......a...aa'], [2, 3, 'aa.....aa.aa.aa'], [3, 5, 'aa....aaaa...a'], [4, 10, 'aaaa'], [7, 14, 'EEE'], [8, 14, 'EEE'], [10, 18, 'aaa']],
  },
  // Rodaja de fragua: núcleo de brasa en un casco de hierro con púas.
  fragua: {
    id: 'ascua', contorno: '#2a0c10', rampas: { a: ROJO, b: ['#3c4650', '#5e6c78', '#8fa0ac', '#c0ced4', '#f4fbfa'] },
    planos: { E: '#ffdf6a', F: '#fff8d0', G: '#ff9a3a' },
    base: [
      '',
      '',
      '......bbbbbb',
      '....bbbbbbbbbb',
      '...bbbaaaaaabbb',
      '..bbbaaaaaaaaabb',
      '..bbaaaGGGGaaaabb',
      '..bbaaGGEEEGaaabb',
      '..bbaaGEEEEEGWNabb',
      '..bbaaGEFFFEGWNabbb',
      '..bbaaGEFFFEGaaabbbb',
      '..bbaaGEFFFEGaaabbbbb',
    ],
    pasos: [
      [[0, 8, 'bb'], [1, 7, 'bbbb'], [4, 1, 'bb'], [3, 2, 'bb'], [3, 14, 'bb'], [2, 15, 'b']],
      [[0, 10, 'bb'], [1, 9, 'bbb'], [5, 1, 'bb'], [2, 4, 'bb'], [1, 4, 'b'], [4, 15, 'bb']],
      [[1, 11, 'bb'], [0, 12, 'b'], [6, 0, 'bb'], [1, 6, 'bb'], [0, 6, 'b'], [5, 16, 'bb']],
      [[0, 7, 'bb'], [1, 7, 'bbb'], [3, 2, 'bb'], [2, 2, 'b'], [2, 13, 'bbb'], [1, 14, 'b']],
    ],
    aviso: [[0, 8, 'bb'], [1, 7, 'bbbb'], [4, 1, 'bb'], [3, 2, 'bb'], [3, 14, 'bb'], [2, 15, 'b'], [6, 7, 'EEEE'], [7, 6, 'EEFFFE'], [8, 6, 'EFFFFFE'], [9, 6, 'EFFFFFE'], [10, 6, 'EFFFFFE'], [11, 6, 'EFFFFFE']],
  },
};

const piezas = new Map();

/** cuadro: 0 a 3 = marcha; 4 = aviso, el último paso antes de avanzar. */
export function pixelesEnemigo(bioma, dir, cuadro = 0) {
  const e = ENEMIGOS[bioma] || ENEMIGOS.pradera;
  const clave = `${e.id}${cuadro}`;
  let z = piezas.get(clave);
  if (!z) {
    const filas = e.base.map((f) => [...f.padEnd(LADO_ENEMIGO, '.')]);
    const parche = cuadro === 4 ? e.aviso : e.pasos[cuadro % 4];
    parche.forEach(([y, x, t]) => [...t].forEach((ch, i) => { if (ch !== '.' || filas[y][x + i] === undefined) filas[y][x + i] = ch; }));
    z = pieza(completar(filas.map((f) => f.join('')), LADO_ENEMIGO), false);
    piezas.set(clave, z);
  }
  return hornearFigura(e, z, dir, 'normal');
}

/** Dibuja un `mover` del motor. `quieto` con movimiento reducido. */
export function dibujarEnemigo(b, m, bioma, tiempo, quieto = false) {
  const T = 16;
  const c = m.path[m.idx];
  const otra = m.path[m.idx + m.dir] || m.path[m.idx - m.dir] || { x: c.x + 1, y: c.y };
  const dir = { x: Math.sign(otra.x - c.x), y: Math.sign(otra.y - c.y) };
  const falta = m.interval - m.timer;
  const cuadro = falta <= 1 && m.interval > 1 ? 4 : quieto ? 0 : Math.floor(tiempo / 130) % 4;
  const L = LADO_ENEMIGO;
  const l = lienzoDe(`enemigo|${bioma}|${cod(dir)}|${cuadro}`, L, L, () => pixelesEnemigo(bioma, dir, cuadro));
  const x = c.x * T + 8 - L / 2;
  const y = c.y * T + 8 - L / 2;
  b.globalAlpha = 0.35;
  b.drawImage(l.sombra, x, y + 3);
  b.globalAlpha = 1;
  b.drawImage(l.dibujo, x, y);
}
