// Une el motor con el dibujo de la serpiente: decide el gesto de la cabeza, los
// bocados que bajan por el cuerpo y el modo de color. Solo lee el estado; no
// escribe nada en el motor.

import { criaturaDe } from './criaturas/index.js';
import { T, dibujarSerpiente } from './serpientePixel.js';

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

/** Color de cada tramo (px desde la cabeza): muerte, golpe, y combo encendido. */
function modoDe(engine, fx, largo) {
  if (fx.apagado) {
    const hasta = fx.parte(fx.apagado.desde, fx.apagado.dura) * largo;
    return (s) => (s <= hasta ? 'apagado' : 'normal');
  }
  if (fx.destello) return 'destello';
  if (engine.comboMult() > 1) return 'encendido';
  if (fx.comboFin) { // se apaga de la cola a la cabeza
    const queda = (1 - fx.parte(fx.comboFin.desde, fx.comboFin.dura)) * largo;
    return (s) => (s < queda ? 'encendido' : 'normal');
  }
  return 'normal';
}

/**
 * Dibuja la serpiente del jugador y lo que suelta la Muda. Devuelve el centro de
 * la cabeza en px del búfer, para el anillo del escudo y el halo de impulso.
 */
export function pintarSerpiente(b, engine, t) {
  const L = engine.levelState;
  const fx = engine.visuales;
  const quieta = Boolean(engine.options.reducirMovimiento);
  const largo = L.snake.length * T;
  const comun = { criatura: criaturaDe(engine.options.aspecto), dir: L.dir, tiempo: quieta ? 0 : engine.time };
  if (fx.piel) {
    b.globalAlpha = 1 - fx.parte(fx.piel.desde, fx.piel.dura);
    dibujarSerpiente(b, { ...comun, celdas: fx.piel.celdas, previas: null, t: 1, modo: 'destello', dentro: 1 });
    b.globalAlpha = 1;
  }
  const gesto = fx.gracia || fx.fantasmas.length ? 'boca' : gestoDe({
    muerta: Boolean(engine.deathCell), cabeza: L.snake[0], dir: L.dir, manzanas: L.apples, pendiente: L.pending && L.pending[0], tiempo: engine.time, quieta,
  });
  const esquina = dibujarSerpiente(b, {
    ...comun,
    celdas: L.snake,
    previas: L.prevSnake,
    t,
    gesto,
    modo: modoDe(engine, fx, largo),
    bultos: fx.posicionBultos().map((s) => s * T),
    // Entra por la trampilla: el cuerpo avanza y desaparece al llegar a ella.
    dentro: fx.entrada ? Math.max(1, Math.round((fx.parte(fx.entrada.desde, fx.entrada.tarda * 0.78) * (largo + T)) / 2) * 2) : 0,
  });
  return { x: esquina.x + 8, y: esquina.y + 8 };
}
