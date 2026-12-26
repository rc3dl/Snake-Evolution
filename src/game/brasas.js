// Brasas: dificultad que el jugador enciende porque quiere, después de su
// primera victoria. Cada una añade UNA regla a las anteriores. Ganar con la más
// alta que tienes abre la siguiente. Nunca caducan ni se apagan solas.
//
// No tocan la velocidad de la serpiente. Las reglas las lee el motor.

export const BRASAS = [
  { nombre: 'Suelo inquieto', desc: 'El derrumbe avanza un 20 % más rápido', derrumbe: 1.2 },
  { nombre: 'Hambre vieja', desc: 'La trampilla pide 5 segmentos más', segmentos: 5 },
  { nombre: 'Mano corta', desc: 'Eliges entre 2 cartas en vez de 3', cartas: -1 },
  { nombre: 'Despertar', desc: 'El derrumbe empieza unos 6 s antes', retraso: -42 },
  { nombre: 'Sin tregua', desc: 'Una carta cada 7 manzanas en vez de 5', manzanas: 2 },
];

export const MONEDAS_POR_BRASA = 0.1; // +10 % de monedas por cada una encendida

/** Reglas sumadas de las `n` primeras brasas. */
export function reglasBrasa(n) {
  const r = { derrumbe: 1, segmentos: 0, cartas: 0, retraso: 0, manzanas: 0, monedas: 1 };
  BRASAS.slice(0, Math.max(0, n || 0)).forEach((b) => {
    r.derrumbe *= b.derrumbe || 1;
    ['segmentos', 'cartas', 'retraso', 'manzanas'].forEach((k) => { r[k] += b[k] || 0; });
    r.monedas += MONEDAS_POR_BRASA;
  });
  return r;
}

/** La más alta que se puede encender: 0 hasta ganar una partida. */
export function brasaDisponible(save) {
  if (!(save.estadisticas?.victorias > 0)) return 0;
  return Math.min(BRASAS.length, (save.brasas?.superada || 0) + 1);
}
