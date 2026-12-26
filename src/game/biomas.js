// Biomas: cómo se ve cada tramo de la campaña.
//
// Son una capa visual. NO sustituyen a `zone` (meadow/cave), de la que dependen
// las monedas y el ritmo del derrumbe: así el balance, las semillas y los retos
// dan lo mismo que antes.
//
// Reglas y tonos completos: docs/evolucion/REGLAS-VISUALES.md.
// Tonos siempre de oscuro a claro:
//   suelo  = junta, losa A, losa B, adorno, adorno claro
//   muro   = contorno, sombra, cara, cuerpo, canto, brillo
//   acento = tres tonos de lo que crece o se incrusta en ese lugar
//   calor  = color hacia el que vira el suelo cuando el derrumbe avanza
// Colores con dueño, que aquí no se usan: rojo = peligro, violeta = trampilla,
// oro = monedas, celeste = protección.

export const BIOMAS = {
  pradera: {
    nombre: 'Pradera', desde: 1, caido: 'escombro', calor: '#54361a',
    suelo: ['#14251b', '#1e3427', '#23402d', '#34603f', '#4c8052'],
    muro: ['#0c1312', '#26322f', '#3a4a45', '#5c6f66', '#8fa294', '#b9c6ae'],
    acento: ['#1f4a32', '#3a7a4d', '#79b563'],
  },
  raigambre: {
    nombre: 'Raigambre', desde: 3, caido: 'escombro', calor: '#5e2c14',
    suelo: ['#1c1315', '#30231f', '#3a2a24', '#584030', '#7a5b3e'],
    muro: ['#140b09', '#38231a', '#543524', '#7a5236', '#a87b4f', '#cfa873'],
    acento: ['#3f4a22', '#6f7d35', '#b3b45a'],
  },
  cisterna: {
    nombre: 'Cisterna', desde: 6, caido: 'lava', calor: '#4a2320',
    suelo: ['#0f2029', '#183040', '#1d3a4c', '#2a5866', '#3e7c84'],
    muro: ['#0a1218', '#24384a', '#38546a', '#5b7f94', '#93b4bd', '#c9dbd3'],
    acento: ['#1d5560', '#2f8286', '#6bb8ae'],
  },
  osario: {
    nombre: 'Osario', desde: 8, caido: 'lava', calor: '#4e2218',
    suelo: ['#17161c', '#292830', '#32313a', '#4c4954', '#6a6670'],
    muro: ['#14110f', '#3a3430', '#5a5147', '#857a67', '#b5a88b', '#dccfad'],
    acento: ['#4a3a4e', '#75607a', '#a893a6'],
  },
  fragua: {
    nombre: 'La Fragua', desde: 10, caido: 'lava', calor: '#561c0a',
    suelo: ['#0d0f12', '#1e2227', '#262b31', '#3c434b', '#566069'],
    muro: ['#08090b', '#22272e', '#363e48', '#566270', '#8795a1', '#bcc7cb'],
    acento: ['#5a4420', '#8f6d2f', '#c9a14c'],
  },
  refugio: {
    nombre: 'Refugio', desde: Infinity, caido: 'escombro', calor: '#3a2417', // sala de descanso
    suelo: ['#22130c', '#3a2417', '#442b1b', '#5f3f28', '#825a37'],
    muro: ['#0c1113', '#2a3538', '#3d4a4d', '#5b6b6c', '#8a9a95', '#b3bdb2'],
    acento: ['#7a2f22', '#a8482f', '#d08a4c'],
  },
};

export const ORDEN_BIOMAS = Object.keys(BIOMAS);

/** Bioma de un nivel (1 a 10); `descanso` = sala entre tramos. */
export function biomaDe(nivel, descanso = false) {
  if (descanso) return 'refugio';
  let elegido = ORDEN_BIOMAS[0];
  for (const id of ORDEN_BIOMAS) if (nivel >= BIOMAS[id].desde) elegido = id;
  return elegido;
}
