// ============================================================================
// Reconocedor de gestos táctiles para jugar SIN botones en pantalla
// ----------------------------------------------------------------------------
// Qué hace: convierte los toques del dedo en acciones del juego. No conoce
// React ni el DOM; recibe coordenadas y tiempos, y avisa con funciones. Por
// eso se puede probar con Node (pruebas/gestos.prueba.mjs).
//
//   Deslizar (en cualquier parte)  → alGiro({x, y})  cambia de dirección
//   Tocar con un dedo              → alHabilidad(0)  primera habilidad
//   Tocar con dos dedos a la vez   → alHabilidad(1)  segunda habilidad
//   Mantener pulsado (~0,65 s)     → alPausa()
//
// El giro se dispara EN CUANTO el dedo se desplaza el umbral (no hace falta
// levantarlo) y el punto de partida se reinicia, de modo que se pueden
// encadenar giros sin despegar el dedo.
//
// Quién lo usa: components/game/GameScreen.jsx (a través de eventos Pointer).
// ============================================================================

export const UMBRAL_GIRO_PX = 18;       // desplazamiento mínimo para contar como deslizamiento
export const TOQUE_MAX_MOVIMIENTO = 12; // por debajo de esto sigue siendo un toque
export const TOQUE_MAX_MS = 260;        // un toque dura menos que esto
export const DOS_DEDOS_VENTANA_MS = 180; // los dos dedos deben bajar casi a la vez
export const PAUSA_MS = 650;            // tiempo de pulsación larga

export class ReconocedorGestos {
  /**
   * @param {object} ganchos
   * @param {(dir: {x: number, y: number}) => void} ganchos.alGiro
   * @param {(ranura: number) => void} ganchos.alHabilidad  0 = un dedo, 1 = dos dedos
   * @param {() => void} ganchos.alPausa
   * @param {number} [ganchos.umbral]  Umbral de giro en píxeles.
   */
  constructor({ alGiro, alHabilidad, alPausa, umbral = UMBRAL_GIRO_PX }) {
    this.alGiro = alGiro || (() => {});
    this.alHabilidad = alHabilidad || (() => {});
    this.alPausa = alPausa || (() => {});
    this.umbral = umbral;
    this.reiniciar();
  }

  /** Olvida cualquier gesto en curso. */
  reiniciar() {
    this.puntos = new Map();
    this.gesto = null;
  }

  /** Un dedo toca la pantalla. `id` identifica al dedo (pointerId). */
  bajar(id, x, y, t) {
    if (this.puntos.size === 0) {
      this.gesto = { inicio: t, maxDedos: 1, movido: false, invalido: false, pausado: false };
    } else if (this.gesto) {
      // Segundo dedo: solo cuenta como «dos dedos» si llega casi a la vez.
      if (t - this.gesto.inicio <= DOS_DEDOS_VENTANA_MS && this.gesto.maxDedos === 1 && !this.gesto.movido) {
        this.gesto.maxDedos = 2;
      } else {
        this.gesto.invalido = true;
      }
    }
    this.puntos.set(id, { x0: x, y0: y, ax: x, ay: y });
  }

  /** Un dedo se mueve. Dispara los giros. */
  mover(id, x, y) {
    const p = this.puntos.get(id);
    const g = this.gesto;
    if (!p || !g) return;

    if (Math.hypot(x - p.x0, y - p.y0) > TOQUE_MAX_MOVIMIENTO) g.movido = true;
    // Con varios dedos no se gira (evita giros accidentales al apoyar la mano).
    if (g.maxDedos > 1 || g.invalido || g.pausado) return;

    const dx = x - p.ax;
    const dy = y - p.ay;
    if (Math.hypot(dx, dy) < this.umbral) return;

    if (Math.abs(dx) > Math.abs(dy)) this.alGiro({ x: dx > 0 ? 1 : -1, y: 0 });
    else this.alGiro({ x: 0, y: dy > 0 ? 1 : -1 });
    // El siguiente giro se mide desde aquí: se pueden encadenar sin levantar el dedo.
    p.ax = x;
    p.ay = y;
  }

  /** Un dedo se levanta. Si era un toque limpio, activa la habilidad. */
  subir(id, t) {
    if (!this.puntos.delete(id)) return;
    if (this.puntos.size > 0) return;
    const g = this.gesto;
    this.gesto = null;
    if (!g || g.movido || g.invalido || g.pausado) return;
    if (t - g.inicio > TOQUE_MAX_MS) return;
    this.alHabilidad(g.maxDedos >= 2 ? 1 : 0);
  }

  /** Comprueba la pulsación larga. Llamar cuando venza el temporizador. */
  comprobarPausa(t) {
    const g = this.gesto;
    if (!g || g.movido || g.invalido || g.pausado) return false;
    if (this.puntos.size !== 1 || g.maxDedos !== 1) return false;
    if (t - g.inicio < PAUSA_MS - 30) return false;
    g.pausado = true;
    this.alPausa();
    return true;
  }
}
