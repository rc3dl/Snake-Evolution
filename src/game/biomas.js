// Biomas: cómo se ve y suena cada tramo de la campaña.
//
// Es solo presentación. Las reglas (monedas, ritmo del derrumbe) dependen de
// `zone` en config.js y no cambian: así el balance, las semillas y los retos
// siguen dando lo mismo que antes.

export const BIOMAS = {
  pradera: { nombre: 'Pradera', lema: 'Donde aún crece la hierba', desde: 1, peligro: 'escombro', musica: 'pradera' },
  ruinas: { nombre: 'Ruinas anegadas', lema: 'El agua recuerda los pasos', desde: 4, peligro: 'escombro', musica: 'ruinas' },
  cueva: { nombre: 'Cuevas de cristal', lema: 'La luz sale de la piedra', desde: 6, peligro: 'lava', musica: 'cueva' },
  fragua: { nombre: 'La Fragua', lema: 'Aquí nació la brasa', desde: 9, peligro: 'lava', musica: 'fragua' },
};

export const ORDEN_BIOMAS = Object.keys(BIOMAS);

/** Bioma de un nivel (1 a 10). */
export function biomaDe(nivel) {
  let elegido = ORDEN_BIOMAS[0];
  for (const id of ORDEN_BIOMAS) if (nivel >= BIOMAS[id].desde) elegido = id;
  return elegido;
}
