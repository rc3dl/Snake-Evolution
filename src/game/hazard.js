// Peligro ambiental: frente que avanza desde un borde del mapa.
// Toda la geometría y los tiempos se calculan aquí; el motor solo acumula
// tiempo real en su propio reloj y dibuja el resultado.

import { CONFIG } from './config';
import { cardData } from './cards';

export function reduction(cards) {
  const lvl = (cards && cards.ceniza) || 0;
  return lvl ? cardData('ceniza', lvl).r : 0;
}

// Intervalo de avance en ticks de peligro (MÁS alto = MÁS lento):
// max(intervalMin, (base − 2·(n−1)) · compensación · zona · (1 − prisa) / (1 − ceniza) / lentitud)
// Las reducciones DIVIDEN: «un 20 % más lento» alarga la espera entre filas.
export function interval(L, cards, slow = 1, haste = 0) {
  const c = CONFIG.hazard;
  const comp = c.levelCompensation[L.n - 1] || 1;
  const zone = c.zoneMult[L.zone] || 1;
  const base = c.intervalBase - c.intervalPerLevel * (L.n - 1);
  const raw = (base * comp * zone * (1 - haste)) / (1 - reduction(cards)) / slow;
  return Math.max(c.intervalMin, Math.round(raw));
}

export function delay(extra = 0) {
  return CONFIG.hazard.initialDelay + extra;
}

// Longitud del eje por el que avanza el frente.
export function axis(L) {
  const h = L.hazard;
  return h.dir === 'up' || h.dir === 'down' ? L.rows : L.cols;
}

// Índice de la casilla desde el borde de origen (0 = primera fila cubierta).
export function index(L, x, y) {
  const dir = L.hazard.dir;
  if (dir === 'up') return L.rows - 1 - y;
  if (dir === 'down') return y;
  if (dir === 'left') return L.cols - 1 - x;
  return x;
}

export function covers(L, x, y) {
  const h = L.hazard;
  if (!h || h.covered <= 0) return false;
  return index(L, x, y) < h.covered;
}

// Avances que faltan para que el frente cubra esa casilla (1 = el siguiente).
export function rowsLeft(L, x, y) {
  return Math.max(0, index(L, x, y) - L.hazard.covered + 1);
}

// Filas entre una casilla y el frente del derrumbe (0 = ya cubierta).
export function distance(L, x, y) {
  if (!L || !L.hazard) return 0;
  return Math.max(0, index(L, x, y) - L.hazard.covered);
}

export function remaining(L, cards, slow = 1, haste = 0) {
  const h = L.hazard;
  if (h.delay > 0) return Math.ceil(h.delay);
  return Math.max(0, Math.ceil(interval(L, cards, slow, haste) - h.timer));
}

// 0 = sin aviso, 1 = justo antes de cubrir la fila.
export function warnRatio(L, cards, slow = 1, haste = 0) {
  const h = L.hazard;
  if (h.delay > 0 || h.freeze > 0) return 0;
  const left = interval(L, cards, slow, haste) - h.timer;
  if (left > CONFIG.hazard.warnTicks) return 0;
  return Math.min(1, 1 - left / CONFIG.hazard.warnTicks);
}
