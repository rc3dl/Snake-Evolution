// ============================================================================
// Partituras: la música del juego como datos
// ----------------------------------------------------------------------------
// Qué hace: guarda la única pieza del juego ("Ronda del guardián", original,
// en re dórico, 16 compases de 4/4) y cómo se toca en cada modo. No produce
// sonido ni conoce Web Audio: eso es cosa de motorAudio.js.
//
// Cómo se escribe
//  - Un compás son 16 pasos (semicorcheas).
//  - MELODÍA: "Re5 durante 3 pasos" es D5:3 y un silencio de 4 es -:4.
//    Cada compás tiene que sumar 16 (lo comprueban las pruebas).
//  - RITMOS:  un carácter por paso. x = golpe fuerte, o = suave, . = nada.
//  - ARPEGIOS: un carácter por paso. 0, 1, 2 = nota del acorde, . = nada.
// ============================================================================

export const PASOS_POR_COMPAS = 16;

const SEMITONOS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** Frecuencia en Hz de una nota escrita como 'D5', 'C#4' o 'Bb3'. */
export function frecuenciaDe(nota) {
  const partes = /^([A-G])([#b]?)(\d)$/.exec(nota);
  if (!partes) throw new Error(`Nota mal escrita: ${nota}`);
  const [, letra, alteracion, octava] = partes;
  const ajuste = alteracion === '#' ? 1 : alteracion === 'b' ? -1 : 0;
  const midi = 12 * (Number(octava) + 1) + SEMITONOS[letra] + ajuste;
  return 440 * 2 ** ((midi - 69) / 12);
}

/** Convierte 'D5:3 -:1 ...' en [{ paso, pasos, frecuencia }], sin silencios. */
function leerCompas(texto) {
  let paso = 0;
  const notas = [];
  for (const ficha of texto.split(' ')) {
    const [nota, largo] = ficha.split(':');
    const pasos = Number(largo);
    if (nota !== '-') notas.push({ paso, pasos, frecuencia: frecuenciaDe(nota) });
    paso += pasos;
  }
  if (paso !== PASOS_POR_COMPAS) throw new Error(`El compás no suma ${PASOS_POR_COMPAS}: ${texto}`);
  return notas;
}

// [bajo (fundamental y nota de apoyo), acorde, melodía]
// El motivo re-mi-fa que se desliza y salta es la firma de la serpiente.
const COMPASES = [
  // A: la serpiente asoma
  ['D2 A2', 'D4 F4 A4', 'D5:3 E5:1 F5:4 A5:6 G5:2'],
  ['D2 G2', 'D4 G4 B4', 'G5:4 F5:2 E5:2 D5:4 B4:4'],
  ['D2 A2', 'F4 A4 C5', 'D5:3 E5:1 F5:4 C6:6 A5:2'],
  ['C3 G2', 'E4 G4 C5', 'G5:8 E5:4 -:4'],
  ['Bb2 F2', 'D4 F4 Bb4', 'F5:3 E5:1 D5:4 F5:6 G5:2'],
  ['A2 F2', 'C4 F4 A4', 'A5:4 G5:2 F5:2 C5:8'],
  ['G2 D3', 'D4 G4 Bb4', 'D5:3 C5:1 Bb4:4 D5:4 G5:4'],
  ['A2 E2', 'C#4 E4 A4', 'E5:6 C#5:2 A4:4 -:4'],
  // B: sube a la luz y vuelve a la noche
  ['Bb2 F2', 'D4 F4 Bb4', 'D5:2 F5:2 Bb5:6 A5:2 F5:4'],
  ['C3 G2', 'E4 G4 C5', 'G5:4 E5:2 G5:2 C6:8'],
  ['A2 E2', 'C4 E4 A4', 'A5:3 G5:1 E5:4 C5:4 E5:4'],
  ['D2 A2', 'D4 F4 A4', 'F5:6 E5:2 D5:8'],
  ['G2 D3', 'D4 G4 Bb4', 'Bb5:3 A5:1 G5:4 D5:4 G5:4'],
  ['F2 A2', 'D4 F4 A4', 'A5:4 F5:2 E5:2 D5:4 F5:4'],
  ['E2 Bb2', 'D4 G4 Bb4', 'E5:3 F5:1 G5:4 Bb5:4 G5:4'],
  ['A2 C#3', 'C#4 E4 G4', 'A5:6 G5:2 E5:2 C#5:2 -:4'],
];

/** La pieza ya traducida a frecuencias: un objeto por compás. */
export const PIEZA = COMPASES.map(([bajo, acorde, melodia]) => ({
  bajo: bajo.split(' ').map(frecuenciaDe),
  acorde: acorde.split(' ').map(frecuenciaDe),
  melodia: leerCompas(melodia),
}));

/**
 * Cómo se toca la pieza en cada modo.
 *  - tempo:    negras por minuto.
 *  - corte:    filtro paso bajo de la música, en Hz.
 *  - capas:    si admite tensión, peligro y el retumbar del derrumbe.
 *  - hereda:   sigue con el tempo y los instrumentos del modo anterior.
 *  - melodia:  octava = multiplicador; compases = cuántos canta de los 16.
 *  - bajo:     [paso, cuál (0 fundamental, 1 apoyo), pasos que dura].
 */
export const MODOS = {
  silencio: { corte: 2000, capas: false },
  campamento: {
    tempo: 72,
    corte: 2600,
    capas: false,
    melodia: { onda: 'triangle', volumen: 0.2, octava: 1, eco: 0.5, compases: 8 },
    arpegio: { patron: '0...1...2...1...', onda: 'pulso25', volumen: 0.055, pasos: 6 },
    bajo: { notas: [[0, 0, 10], [10, 1, 5]], volumen: 0.15 },
  },
  pradera: {
    tempo: 104,
    corte: 5200,
    capas: true,
    melodia: { onda: 'pulso25', volumen: 0.12, octava: 1, eco: 0.25, compases: 16 },
    arpegio: { patron: '0.1.2.1.0.1.2.1.', onda: 'triangle', volumen: 0.075, pasos: 2.5 },
    bajo: { notas: [[0, 0, 5], [6, 1, 2], [8, 0, 3], [12, 1, 3]], volumen: 0.17 },
    escobilla: '..o...x...o...xo',
  },
  cueva: {
    tempo: 92,
    corte: 3000,
    capas: true,
    melodia: { onda: 'pulso12', volumen: 0.15, octava: 0.5, eco: 0.6, compases: 16 },
    arpegio: { patron: '0..2..1...2..1..', onda: 'triangle', volumen: 0.075, pasos: 4 },
    bajo: { notas: [[0, 0, 7], [8, 0, 4], [13, 1, 3]], volumen: 0.18 },
    escobilla: '......o.......o.',
  },
  descanso: { corte: 700, capas: false, hereda: true },
};

/** Capa de tensión: pulso del bajo, bombo y cascabel de serpiente. */
export const TENSION = {
  pulso: '0.0.1.0.0.0.1.0.',
  bombo: 'x.....o.x.....o.',
  cascabel: '....o.o.....oxox',
};

/** Capa de peligro: tambor cerrado y roce de semitono sobre la fundamental. */
export const PELIGRO = {
  tambor: 'x..o..x.x..o..xx',
  roce: '0010001000100110',
};
