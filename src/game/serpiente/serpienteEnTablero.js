// Une el motor con el dibujo de la serpiente: decide el gesto de la cabeza, los
// bocados que bajan por el cuerpo y el modo de color. Solo lee el estado; no
// escribe nada en el motor.

import { criaturaDe } from './criaturas/index.js';
import { T, dibujarSerpiente } from './serpientePixel.js';

const MS_POR_CASILLA = 35; // velocidad del bocado, ver game-feel/EVENTOS.md
const bocados = new WeakMap(); // levelState -> { tick, tiempos }

function bultosDe(engine, L) {
  let r = bocados.get(L);
  if (!r) { r = { tick: -1, tiempos: [] }; bocados.set(L, r); }
  if (r.tick !== engine.lastTickAt) {
    r.tick = engine.lastTickAt;
    if (L.prevSnake && L.snake.length > L.prevSnake.length) r.tiempos.push(engine.lastTickAt);
  }
  const fin = L.snake.length * T;
  r.tiempos = r.tiempos.filter((t0) => ((engine.time - t0) / MS_POR_CASILLA) * T < fin && engine.time - t0 < 1200);
  return r.tiempos.map((t0) => ((engine.time - t0) / MS_POR_CASILLA) * T);
}

/** Gesto de la cabeza. Función pura y comprobable. */
export function gestoDe({ muerta, cabeza, dir, manzanas, pendiente, tiempo, quieta }) {
  if (muerta) return 'ko';
  const cerca = (manzanas || []).some((a) => [0, 1, 2].some((d) => a.x === cabeza.x + dir.x * d && a.y === cabeza.y + dir.y * d));
  if (cerca) return 'boca';
  if (pendiente) {
    const giro = dir.x * pendiente.y - dir.y * pendiente.x;
    // El dibujo de «izquierda» y «arriba» va reflejado, no girado.
    const reflejo = dir.x === -1 || dir.y === 1 ? -1 : 1;
    if (giro) return giro * reflejo > 0 ? 'mira-der' : 'mira-izq';
  }
  if (quieta) return 'normal';
  if (tiempo % 3700 < 130) return 'parpadeo';
  if (tiempo % 5300 > 4950) return 'gesto';
  return 'normal';
}

/**
 * Sustituye al dibujo de cuerpo y cabeza de `drawSnake`. Devuelve el centro de
 * la cabeza en px del búfer, para el anillo del escudo y el halo de impulso.
 */
export function pintarSerpiente(b, engine, t, modo) {
  const L = engine.levelState;
  const quieta = Boolean(engine.options.reducirMovimiento);
  const muerta = Boolean(engine.deathCell);
  const esquina = dibujarSerpiente(b, {
    criatura: criaturaDe(engine.options.aspecto),
    celdas: L.snake,
    previas: L.prevSnake,
    t,
    dir: L.dir,
    tiempo: quieta ? 0 : engine.time,
    gesto: gestoDe({
      muerta, cabeza: L.snake[0], dir: L.dir, manzanas: L.apples, pendiente: L.pending && L.pending[0], tiempo: engine.time, quieta,
    }),
    modo: modo || (L.shieldFlash > 0 ? 'destello' : 'normal'),
    bultos: quieta ? [] : bultosDe(engine, L),
  });
  return { x: esquina.x + 8, y: esquina.y + 8 };
}
