// ============================================================================
// Controlador de animaciones por fotogramas (spritesheet)
// ----------------------------------------------------------------------------
// Qué hace: decide QUÉ fotograma se muestra en cada momento. No dibuja nada y
// no conoce React ni el DOM: solo recibe el tiempo transcurrido con
// `actualizar(dtMs)`. Por eso se puede probar con Node (ver /pruebas).
//
// Quién lo usa:  SerpienteGuardian.jsx (dibuja)  y  secuenciaJugar.js (guion).
//
// Conceptos
//  - CLIP:   tramo de fotogramas de la hoja (nombre, inicio, cantidad, fps).
//            Los define herramientas/generar_serpiente.py en el .json.
//  - ESTADO: qué clip suena y qué pasa al terminar (repetir, pasar a otro
//            estado o quedarse en el último fotograma). Ver ESTADOS.
//  - MARCA:  evento que se dispara al llegar a un fotograma concreto
//            (por ejemplo el "impacto" de la embestida).
// ============================================================================

// Tiempo máximo que se procesa por llamada. Evita saltos enormes si la
// pestaña estuvo en segundo plano.
const DT_MAXIMO_MS = 100;

// Cada cuánto aparece una variación (parpadeo o cola) en reposo, en ms.
const VARIACION_MIN_MS = 2200;
const VARIACION_EXTRA_MS = 3000;

/**
 * Estados de la serpiente.
 *  - clip:      clip del spritesheet que se reproduce.
 *  - bucle:     si es true, vuelve al primer fotograma al terminar.
 *  - siguiente: estado al que pasa cuando el clip termina.
 *  - mantener:  se queda congelado en el ÚLTIMO fotograma del clip.
 *  - marcas:    { índiceDeFotograma: 'nombreDeEvento' }.
 */
export const ESTADOS = {
  reposo: { clip: 'idle', bucle: true },
  parpadeo: { clip: 'parpadeo', siguiente: 'reposo' },
  cola: { clip: 'cola', siguiente: 'reposo' },
  amenaza: { clip: 'amenaza', siguiente: 'amenazando' },
  amenazando: { clip: 'amenaza', mantener: true },
  siseo: { clip: 'siseo', siguiente: 'amenazando' },
  embestida: { clip: 'ataque', siguiente: 'embestidaFinal', marcas: { 3: 'impacto' } },
  embestidaFinal: { clip: 'ataque', mantener: true },
  regreso: { clip: 'regreso', siguiente: 'reposo' },
};

export class ControladorAnimacion {
  /**
   * @param {object} definicion  Contenido de serpiente-guardian.json
   *                             ({ ancho, alto, columnas, clips }).
   * @param {object} [opciones]
   * @param {(evento: object) => void} [opciones.alEvento]
   *        Recibe { tipo: 'estado', estado } al cambiar de estado y
   *        { tipo: 'marca', nombre } al cruzar una marca de fotograma.
   * @param {() => number} [opciones.azar]  Generador 0..1 (inyectable en pruebas).
   * @param {boolean} [opciones.variaciones]  Parpadeos y cola en reposo.
   */
  constructor(definicion, { alEvento, azar = Math.random, variaciones = true } = {}) {
    this.definicion = definicion;
    this.alEvento = alEvento || (() => {});
    this.azar = azar;
    this.variaciones = variaciones;
    this.pausado = false;
    this.nombre = null;
    this.pasarA('reposo');
  }

  /**
   * Cambia de estado al instante y empieza su clip desde el principio
   * (o desde el último fotograma si el estado es "mantener").
   * Devuelve false si el estado o su clip no existen (no hace nada).
   */
  pasarA(nombre) {
    const estado = ESTADOS[nombre];
    const clip = estado && this.definicion.clips[estado.clip];
    if (!clip) return false;

    this.nombre = nombre;
    this.estado = estado;
    this.clip = clip;
    this.indice = estado.mantener ? clip.cantidad - 1 : 0;
    this.acumulado = 0;
    this.terminado = Boolean(estado.mantener);
    this.tiempoEnReposo = 0;
    this.proximaVariacion = VARIACION_MIN_MS + this.azar() * VARIACION_EXTRA_MS;

    this.alEvento({ tipo: 'estado', estado: nombre });
    return true;
  }

  /** Índice absoluto del fotograma actual dentro del spritesheet. */
  get fotograma() {
    return this.clip.inicio + this.indice;
  }

  /** Rectángulo del fotograma actual dentro de la imagen (para drawImage). */
  origen() {
    const { ancho, alto, columnas } = this.definicion;
    const f = this.fotograma;
    return { x: (f % columnas) * ancho, y: Math.floor(f / columnas) * alto, ancho, alto };
  }

  /** Congela o reanuda la animación (se usa con "reducir movimiento"). */
  pausar(valor = true) {
    this.pausado = valor;
  }

  /**
   * Avanza el tiempo. Puede cruzar varios fotogramas si dtMs es grande.
   * @param {number} dtMs  Milisegundos desde la llamada anterior.
   */
  actualizar(dtMs) {
    if (this.pausado || this.terminado) return;
    const dt = Math.min(DT_MAXIMO_MS, Math.max(0, dtMs));
    const paso = 1000 / this.clip.fps;

    this.acumulado += dt;
    this.tiempoEnReposo += dt;

    // Se guarda el estado de partida: si un avance cambia de estado, el resto
    // del tiempo ya no corresponde al clip anterior.
    const estadoInicial = this.nombre;
    while (this.acumulado >= paso && !this.terminado && this.nombre === estadoInicial) {
      this.acumulado -= paso;
      this.avanzarFotograma();
    }
  }

  /** Pasa al fotograma siguiente y resuelve el final del clip. */
  avanzarFotograma() {
    const ultimo = this.clip.cantidad - 1;

    if (this.indice < ultimo) {
      this.indice += 1;
      const marca = this.estado.marcas && this.estado.marcas[this.indice];
      if (marca) this.alEvento({ tipo: 'marca', nombre: marca });
      return;
    }

    if (this.estado.bucle) {
      this.indice = 0;
      this.alCompletarCiclo();
    } else if (this.estado.siguiente) {
      this.pasarA(this.estado.siguiente);
    } else {
      this.terminado = true;
    }
  }

  /**
   * Fin de una vuelta del reposo. Es el único momento en que se permite
   * una variación, para que el parpadeo empiece en un fotograma de reposo
   * (los clips de variación parten de la pose de reposo, sin saltos).
   */
  alCompletarCiclo() {
    if (!this.variaciones || this.nombre !== 'reposo') return;
    if (this.tiempoEnReposo < this.proximaVariacion) return;
    this.pasarA(this.azar() < 0.7 ? 'parpadeo' : 'cola');
  }
}
