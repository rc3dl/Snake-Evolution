// Los cinco tramos del descenso y lo que cada uno deja en el campamento.
// Solo nombres y niveles: la zona del motor (`zone`) sigue mandando en la partida.

export const TRAMOS = [
  { id: 'pradera', nombre: 'Pradera de las ruinas', desde: 1, hasta: 2 },
  { id: 'raigambre', nombre: 'Raigambre', desde: 3, hasta: 5, recuerdo: { id: 'enredadera', texto: 'Una enredadera trepa ya por el campamento.' } },
  { id: 'cisterna', nombre: 'Cisterna hundida', desde: 6, hasta: 7, recuerdo: { id: 'setas', texto: 'Han brotado setas en el campamento.' } },
  { id: 'osario', nombre: 'Osario de los ancestros', desde: 8, hasta: 9, recuerdo: { id: 'fuente', texto: 'En el campamento vuelve a correr la fuente.' } },
  { id: 'fragua', nombre: 'Corazón de la fragua', desde: 10, hasta: 10, recuerdo: { id: 'craneo', texto: 'Un cráneo ancestral guarda el campamento.' } },
];

const VICTORIA = { nombre: 'Las puertas de la fragua', recuerdo: { id: 'estandarte', texto: 'Tus estandartes cuelgan en el campamento.' } };

export function tramoDe(nivel) {
  return TRAMOS.find((t) => nivel <= t.hasta) || TRAMOS[TRAMOS.length - 1];
}

/** Tramo que se pisa por primera vez entre dos guardados, el más hondo; o null. */
export function tramoNuevo(antes, despues) {
  if (!antes?.estadisticas?.victorias && despues.estadisticas.victorias > 0) return { ...TRAMOS[4], ...VICTORIA };
  const t = tramoDe(despues.maxLevel);
  return t.recuerdo && (antes?.maxLevel || 0) < t.desde && despues.maxLevel >= t.desde ? t : null;
}
