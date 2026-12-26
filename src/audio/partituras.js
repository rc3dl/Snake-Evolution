// ============================================================================
// Partituras: la música del juego como datos
// ----------------------------------------------------------------------------
// Qué hace: guarda las piezas del juego (todas originales, en 4/4) y cómo se
// toca cada una. No produce sonido ni conoce Web Audio: eso es cosa de
// motorAudio.js.
//
// Un solo motivo, re-mi-fa-LA, recorre el descenso y se va oscureciendo:
//   pradera    "Ronda del guardián"     re dórico       re mi  fa  la
//   raigambre  "Danza de raíces"        re eólico       en tresillo 3+3+2
//   refugio    "Farol"                  fa mayor        fa sol la  do
//   cisterna   "Agua vieja"             re dórico       lento, con eco
//   osario     "Danza de vértebras"     re frigio       re mib fa  la
//   fragua     "Corazón de la fragua"   re frigio mayor re mib fa# la
//   hondon     "Lo que pesa"            re menor        del revés y grave: fa mib
//                                       re LA; en la parte B contesta la serpiente
// Todas giran sobre re: los efectos afinados encajan en cualquier bioma.
//
// Cómo se escribe
//  - Un compás son 16 pasos (semicorcheas).
//  - MELODÍA: "Re5 durante 3 pasos" es D5:3 y un silencio de 4 es -:4.
//    Cada compás tiene que sumar 16 (lo comprueban las pruebas).
//  - RITMOS:  un carácter por paso. x = golpe fuerte, o = suave, . = nada.
//  - ARPEGIOS: un carácter por paso. 0, 1, 2 = nota del acorde, . = nada.
//  - GOLPES:  [instrumento de GOLPES, ritmo]. Los fabrica motorAudio.js.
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
const RONDA = [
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

const RAIGAMBRE = [
  // A: raíces que empujan, de tres en tres
  ['D2 A2', 'D4 F4 A4', 'D5:3 E5:3 F5:2 D5:3 A4:3 -:2'],
  ['D2 A2', 'D4 F4 A4', 'F5:3 E5:3 D5:2 C5:6 -:2'],
  ['Bb2 F2', 'D4 F4 Bb4', 'D5:3 F5:3 Bb5:2 A5:3 F5:3 -:2'],
  ['C3 G2', 'E4 G4 C5', 'G5:3 E5:3 C5:2 E5:6 -:2'],
  ['D2 A2', 'D4 F4 A4', 'D5:3 E5:3 F5:2 A5:3 G5:3 F5:2'],
  ['G2 D3', 'D4 G4 Bb4', 'G5:3 Bb5:3 A5:2 G5:3 D5:3 -:2'],
  ['A2 E2', 'C4 E4 A4', 'E5:3 C5:3 A4:2 C5:3 E5:3 G5:2'],
  ['D2 A2', 'D4 F4 A4', 'F5:3 E5:3 C5:2 D5:6 -:2'],
  // B: un claro entre los troncos
  ['F2 C3', 'C4 F4 A4', 'A5:3 C6:3 A5:2 F5:6 -:2'],
  ['C3 G2', 'E4 G4 C5', 'G5:3 A5:3 G5:2 E5:6 -:2'],
  ['G2 D3', 'D4 G4 Bb4', 'Bb5:3 A5:3 G5:2 D5:6 G5:2'],
  ['D2 A2', 'D4 F4 A4', 'A5:3 F5:3 D5:2 A4:6 -:2'],
  ['Bb2 F2', 'D4 F4 Bb4', 'D5:3 E5:3 F5:2 Bb5:6 A5:2'],
  ['A2 C3', 'C4 F4 A4', 'A5:3 G5:3 F5:2 C5:6 -:2'],
  ['E2 Bb2', 'D4 G4 Bb4', 'E5:3 F5:3 G5:2 Bb5:3 G5:3 E5:2'],
  ['A2 E2', 'C#4 E4 A4', 'C#5:3 E5:3 A5:2 E5:4 -:4'],
];

const REFUGIO = [
  // El motivo en mayor: el único sitio donde la serpiente está a salvo
  ['F2 C3', 'C4 F4 A4', 'F5:4 G5:2 A5:6 C5:4'],
  ['D2 A2', 'D4 F4 A4', 'A5:4 F5:4 D5:8'],
  ['Bb2 F2', 'D4 F4 Bb4', 'D5:4 F5:2 Bb5:6 A5:4'],
  ['C3 G2', 'E4 G4 C5', 'G5:10 -:6'],
  ['A2 F2', 'C4 F4 A4', 'A5:4 G5:2 F5:6 C5:4'],
  ['G2 D3', 'D4 G4 Bb4', 'Bb5:4 A5:4 G5:8'],
  ['C3 G2', 'E4 G4 Bb4', 'E5:4 F5:2 G5:6 E5:4'],
  ['F2 C3', 'C4 F4 A4', 'F5:12 -:4'],
];

const CISTERNA = [
  // A: notas largas para que el eco conteste
  ['D2 A2', 'D4 A4 C5', 'D5:6 E5:2 F5:8'],
  ['Bb2 F2', 'D4 F4 A4', 'A5:12 -:4'],
  ['A2 F2', 'C4 F4 A4', 'G5:6 F5:2 C5:8'],
  ['C3 G2', 'D4 E4 G4', 'E5:12 -:4'],
  ['G2 D3', 'D4 A4 Bb4', 'D5:6 F5:2 A5:8'],
  ['F2 A2', 'D4 F4 A4', 'F5:6 E5:2 D5:8'],
  ['E2 B2', 'D4 G4 B4', 'G5:6 E5:2 B4:8'],
  ['A2 E2', 'D4 E4 A4', 'A4:12 -:4'],
  // B: la luz que baja por el brocal
  ['Bb2 F2', 'D4 F4 Bb4', 'Bb5:6 A5:2 F5:8'],
  ['C3 G2', 'E4 G4 C5', 'G5:6 E5:2 C5:8'],
  ['D2 A2', 'D4 F4 A4', 'A5:6 F5:2 D5:4 E5:4'],
  ['D2 A2', 'D4 F4 A4', 'F5:12 -:4'],
  ['G2 D3', 'D4 G4 Bb4', 'Bb5:6 A5:2 G5:4 D5:4'],
  ['Bb2 F2', 'D4 F4 A4', 'D5:6 F5:2 A5:8'],
  ['A2 E2', 'D4 E4 A4', 'E5:6 D5:2 A4:8'],
  ['A2 E2', 'C#4 E4 A4', 'C#5:6 E5:2 A4:4 -:4'],
];

const OSARIO = [
  // A: pasos secos y huecos entre los huesos
  ['D2 A2', 'D4 F4 A4', 'D5:2 -:1 D5:1 Eb5:2 F5:2 A5:2 -:2 F5:2 -:2'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'G5:2 -:1 F5:1 Eb5:2 F5:2 D5:4 -:4'],
  ['D2 A2', 'D4 F4 A4', 'D5:2 -:1 D5:1 Eb5:2 F5:2 Bb5:2 -:2 A5:2 -:2'],
  ['C3 G2', 'C4 Eb4 G4', 'G5:2 -:1 F5:1 Eb5:2 C5:2 Eb5:4 -:4'],
  ['D2 A2', 'D4 F4 A4', 'A5:2 -:1 A5:1 Bb5:2 A5:2 F5:2 -:2 D5:2 -:2'],
  ['G2 D3', 'D4 G4 Bb4', 'Bb5:2 A5:2 G5:2 F5:2 G5:4 -:4'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'Eb5:2 F5:2 G5:2 Bb5:2 G5:2 -:2 Eb5:2 -:2'],
  ['D2 A2', 'D4 F4 A4', 'F5:2 Eb5:2 D5:2 C5:2 D5:4 -:4'],
  // B: los ancestros cantan
  ['Bb2 F2', 'D4 F4 Bb4', 'F5:4 D5:2 F5:2 Bb5:4 -:4'],
  ['C3 G2', 'C4 Eb4 G4', 'Eb5:4 C5:2 Eb5:2 G5:4 -:4'],
  ['D2 A2', 'D4 F4 A4', 'F5:4 D5:2 F5:2 A5:6 G5:2'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'G5:4 F5:2 Eb5:2 Bb4:4 -:4'],
  ['G2 D3', 'D4 G4 Bb4', 'D5:2 -:1 D5:1 G5:2 A5:2 Bb5:2 -:2 G5:2 -:2'],
  ['F2 C3', 'C4 F4 Ab4', 'Ab5:2 G5:2 F5:2 C5:2 F5:4 -:4'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'G5:2 F5:2 Eb5:2 G5:2 Bb5:6 -:2'],
  ['A2 Eb2', 'C4 Eb4 A4', 'A5:2 G5:2 Eb5:2 C5:2 A4:4 -:4'],
];

const FRAGUA = [
  // A: el motivo del campamento, al rojo
  ['D2 A2', 'D4 F#4 A4', 'D5:3 Eb5:1 F#5:4 A5:6 G5:2'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'G5:4 F5:2 Eb5:2 D5:4 -:4'],
  ['D2 A2', 'D4 F#4 A4', 'D5:3 Eb5:1 F#5:4 C6:6 Bb5:2'],
  ['C3 G2', 'C4 Eb4 G4', 'G5:6 Eb5:2 C5:4 -:4'],
  ['G2 D3', 'D4 G4 Bb4', 'Bb5:3 A5:1 G5:4 D5:4 G5:4'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'Bb5:4 G5:4 Eb5:8'],
  ['A2 Eb2', 'C4 Eb4 A4', 'A5:3 G5:1 Eb5:4 C5:4 Eb5:4'],
  ['D2 A2', 'D4 F#4 A4', 'F#5:6 Eb5:2 D5:4 -:4'],
  // B: el fuelle se abre
  ['G2 D3', 'D4 G4 Bb4', 'D5:2 G5:2 Bb5:6 A5:2 G5:4'],
  ['C3 G2', 'C4 Eb4 G4', 'Eb5:2 G5:2 C6:8 -:4'],
  ['F2 C3', 'C4 F4 A4', 'A5:3 G5:1 F5:4 C5:4 F5:4'],
  ['Bb2 F2', 'D4 F4 Bb4', 'Bb5:6 A5:2 F5:4 D5:4'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'G5:3 F5:1 Eb5:4 Bb4:4 Eb5:4'],
  ['C3 G2', 'C4 Eb4 G4', 'Eb5:4 D5:2 C5:2 G5:8'],
  ['D2 A2', 'D4 F#4 A4', 'A5:3 G5:1 F#5:4 Eb5:4 F#5:4'],
  ['D2 A2', 'D4 F#4 A4', 'D5:6 Eb5:2 F#5:4 -:4'],
];

const HONDON = [
  // A: habla Hondón, una octava abajo: el motivo cae en vez de subir
  ['D2 A2', 'D4 F4 A4', 'F5:3 Eb5:1 D5:4 A4:6 -:2'],
  ['D2 A2', 'D4 F4 A4', 'D5:2 -:2 D5:2 F5:2 G#5:4 A5:4'],
  ['Bb2 F2', 'D4 F4 Bb4', 'F5:3 Eb5:1 D5:4 Bb4:6 -:2'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'G5:6 F5:2 Eb5:4 -:4'],
  ['G2 D3', 'D4 G4 Bb4', 'Bb5:3 A5:1 G5:4 D5:6 -:2'],
  ['D2 A2', 'D4 F4 A4', 'F5:3 Eb5:1 D5:4 A4:6 -:2'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'G5:3 F5:1 Eb5:4 Bb4:4 Eb5:4'],
  ['A2 E2', 'C#4 E4 A4', 'A5:4 G5:2 E5:2 C#5:4 -:4'],
  // B: contesta la serpiente, arriba y con el motivo al derecho
  ['Bb2 F2', 'D4 F4 Bb4', 'D5:2 F5:2 Bb5:4 A5:4 F5:4'],
  ['C3 G2', 'E4 G4 C5', 'E5:2 G5:2 C6:4 Bb5:2 A5:2 G5:4'],
  ['D2 A2', 'D4 F4 A4', 'D5:3 E5:1 F5:4 A5:8'],
  ['D2 A2', 'D4 F4 A4', 'C6:6 Bb5:2 A5:4 F5:4'],
  ['G2 D3', 'D4 G4 Bb4', 'G5:3 A5:1 Bb5:4 D6:4 Bb5:4'],
  ['Eb2 Bb2', 'Eb4 G4 Bb4', 'Bb5:4 G5:4 Eb5:4 G5:4'],
  ['E2 Bb2', 'E4 G4 Bb4', 'G5:3 F5:1 E5:4 Bb5:4 G5:4'],
  ['A2 E2', 'C#4 E4 A4', 'A5:6 G5:2 E5:2 C#5:2 -:4'],
];

/** Traduce una pieza a frecuencias: un objeto por compás. */
const leerPieza = (compases) => compases.map(([bajo, acorde, melodia]) => ({
  bajo: bajo.split(' ').map(frecuenciaDe),
  acorde: acorde.split(' ').map(frecuenciaDe),
  melodia: leerCompas(melodia),
  // Sensibles que piden subir medio tono a los efectos afinados (ver recetas.js).
  mayor: acorde.includes('F#'),
  sensible: acorde.includes('C#'),
}));

export const PIEZAS = {
  ronda: leerPieza(RONDA),
  raigambre: leerPieza(RAIGAMBRE),
  refugio: leerPieza(REFUGIO),
  cisterna: leerPieza(CISTERNA),
  osario: leerPieza(OSARIO),
  fragua: leerPieza(FRAGUA),
  hondon: leerPieza(HONDON),
};

/** La pieza original, "Ronda del guardián". */
export const PIEZA = PIEZAS.ronda;

/**
 * Cómo se toca cada modo.
 *  - pieza:    cuál de PIEZAS suena.
 *  - tempo:    negras por minuto.
 *  - corte:    filtro paso bajo de la música, en Hz.
 *  - capas:    si admite tensión, peligro y el retumbar del derrumbe.
 *  - hereda:   sigue con el tempo y los instrumentos del modo anterior.
 *  - melodia:  octava = multiplicador; compases = cuántos canta; calla =
 *              cuántos guarda silencio al principio de las vueltas pares, para
 *              que el oído descanse.
 *              respuesta = otro instrumento a partir de un compás.
 *  - fases:    es un jefe: la música sube con fase().
 *  - eco:      [pasos de retardo, realimentación]. Sin él, el de siempre.
 *  - bajo:     [paso, cuál (0 fundamental, 1 apoyo), pasos que dura].
 *  - racha:    adorno agudo que se abre con el combo.
 */
export const MODOS = {
  silencio: { corte: 2000, capas: false },
  campamento: {
    pieza: 'ronda',
    tempo: 72,
    corte: 2600,
    capas: false,
    melodia: { onda: 'triangle', volumen: 0.2, octava: 1, eco: 0.5, compases: 8 },
    arpegio: { patron: '0...1...2...1...', onda: 'pulso25', volumen: 0.055, pasos: 6 },
    bajo: { notas: [[0, 0, 10], [10, 1, 5]], volumen: 0.15 },
  },
  pradera: {
    pieza: 'ronda',
    tempo: 104,
    corte: 5200,
    capas: true,
    melodia: { onda: 'pulso25', volumen: 0.12, octava: 1, eco: 0.25, compases: 16, calla: 8 },
    arpegio: { patron: '0.1.2.1.0.1.2.1.', onda: 'triangle', volumen: 0.075, pasos: 2.5 },
    bajo: { notas: [[0, 0, 5], [6, 1, 2], [8, 0, 3], [12, 1, 3]], volumen: 0.17 },
    escobilla: '..o...x...o...xo',
    racha: { patron: '..0.1...2...1.0.', onda: 'pulso25', octava: 2, volumen: 0.05 },
  },
  cueva: {
    pieza: 'ronda',
    tempo: 92,
    corte: 3000,
    capas: true,
    melodia: { onda: 'pulso12', volumen: 0.15, octava: 0.5, eco: 0.6, compases: 16, calla: 8 },
    arpegio: { patron: '0..2..1...2..1..', onda: 'triangle', volumen: 0.075, pasos: 4 },
    bajo: { notas: [[0, 0, 7], [8, 0, 4], [13, 1, 3]], volumen: 0.18 },
    escobilla: '......o.......o.',
    racha: { patron: '0.....1...2.....', onda: 'vidrio', octava: 2, volumen: 0.07 },
  },
  descanso: { corte: 700, capas: false, hereda: true },

  raigambre: {
    pieza: 'raigambre',
    tempo: 108,
    corte: 4600,
    capas: true,
    melodia: { onda: 'cana', volumen: 0.13, octava: 1, eco: 0.2, compases: 16, calla: 8 },
    arpegio: { patron: '0..1..2.0..2..1.', onda: 'madera', volumen: 0.11, pasos: 3 },
    bajo: { notas: [[0, 0, 3], [6, 1, 2], [8, 0, 3], [14, 1, 2]], volumen: 0.18 },
    golpes: [['tronco', 'x..o..x.o..x..o.'], ['hojas', '..o...o...o...oo']],
    racha: { patron: '2..1..0.2..0..1.', onda: 'madera', octava: 2, volumen: 0.09 },
  },
  refugio: {
    pieza: 'refugio',
    tempo: 76,
    corte: 2800,
    capas: false,
    melodia: { onda: 'cana', volumen: 0.17, octava: 1, eco: 0.35, compases: 8 },
    arpegio: { patron: '0...1...2...1...', onda: 'madera', volumen: 0.13, pasos: 5 },
    bajo: { notas: [[0, 0, 9], [10, 1, 5]], volumen: 0.14 },
  },
  cisterna: {
    pieza: 'cisterna',
    tempo: 88,
    corte: 4200,
    capas: true,
    eco: [3, 0.5],
    melodia: { onda: 'vidrio', volumen: 0.095, octava: 1, eco: 0.7, compases: 16, calla: 8 },
    arpegio: { patron: '0..1..2...1..2..', onda: 'triangle', volumen: 0.06, pasos: 5, eco: true },
    bajo: { notas: [[0, 0, 10], [12, 1, 4]], volumen: 0.17 },
    golpes: [['gota', '......o......x..']],
    racha: { patron: '0.1.2...0.1.2...', onda: 'vidrio', octava: 2, volumen: 0.06 },
  },
  osario: {
    pieza: 'osario',
    tempo: 100,
    corte: 4400,
    capas: true,
    eco: [2, 0.3],
    melodia: { onda: 'hueso', volumen: 0.24, octava: 1, eco: 0.3, compases: 16, calla: 8, seca: true },
    arpegio: { patron: '0.....1...2...1.', onda: 'pulso12', volumen: 0.08, pasos: 2 },
    bajo: { notas: [[0, 0, 4], [6, 0, 2], [10, 1, 3]], volumen: 0.19 },
    golpes: [['hueso', '..x...x.o.x...xo'], ['tronco', 'x.......x..o....']],
    racha: { patron: '0.12..0.12..210.', onda: 'hueso', octava: 2, volumen: 0.07 },
  },
  fragua: {
    pieza: 'fragua',
    tempo: 112,
    corte: 5000,
    capas: true,
    melodia: { onda: 'trompa', volumen: 0.13, octava: 1, eco: 0.25, compases: 16, calla: 8 },
    arpegio: { patron: '0.0.1.0.2.0.1.0.', onda: 'pulso25', volumen: 0.05, pasos: 1.5 },
    bajo: { notas: [[0, 0, 2], [3, 0, 2], [6, 1, 2], [8, 0, 2], [11, 0, 2], [14, 1, 2]], volumen: 0.18 },
    golpes: [['yunque', '....x.......x.o.'], ['tronco', 'x.....x.x.....o.']],
    racha: { patron: '..2.1.0...2.1.0.', onda: 'pulso12', octava: 2, volumen: 0.06 },
  },
  hondon: {
    pieza: 'hondon',
    tempo: 112,
    corte: 5200,
    capas: true,
    fases: true,
    melodia: { onda: 'trompa', volumen: 0.2, octava: 0.5, eco: 0.1, compases: 16, respuesta: { desde: 8, onda: 'cana', octava: 1, volumen: 0.17 } },
    arpegio: { patron: '..0...1...0..21.', onda: 'pulso25', volumen: 0.06, pasos: 1.5 },
    bajo: { notas: [[0, 0, 3], [4, 0, 1], [6, 1, 2], [8, 0, 3], [12, 0, 1], [14, 1, 2]], volumen: 0.18 },
    golpes: [['tronco', 'x...x.x.x...x.xo'], ['hojas', '..o...o...o...o.']],
    racha: { patron: '2.1.0.1.2.1.0.1.', onda: 'pulso25', octava: 2, volumen: 0.05 },
  },
};

/** Intensidad mínima de la música en cada fase del jefe (0 = sin jefe). */
export const FASES = [0, 0.18, 0.45, 1];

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
