// ============================================================================
// Secuencia de JUGAR
// ----------------------------------------------------------------------------
// Qué hace: orquesta lo que pasa desde que se pulsa JUGAR hasta que empieza
// la partida. Las fases se encadenan con los EVENTOS del controlador de
// animación (no con temporizadores sueltos), así la serpiente y los efectos
// del escenario nunca se desincronizan.
//
//   amenaza   → levanta la cabeza y los ojos se intensifican
//   siseo     → abre la boca y saca la lengua
//   embestida → se lanza hacia el espectador
//   impacto   → fogonazo y partículas (fotograma 3 de la embestida)
//   transicion→ fundido a negro; al terminar se llama a `alTerminar`
//
// Protecciones: `iniciar` solo funciona una vez (no hay dobles ejecuciones),
// `alTerminar` se llama exactamente una vez y `cancelar` deja todo inerte.
//
// Quién lo usa: PantallaCampamento.jsx. Se alimenta con `alEventoControlador`
// (eventos de la serpiente) y `actualizar` (tiempo del bucle de dibujo).
// ============================================================================

export const FASES = ['reposo', 'amenaza', 'siseo', 'embestida', 'impacto', 'transicion'];

// Duración del fundido final, en ms.
const TRANSICION_MS = 420;
// Si se salta la secuencia, el fundido se acorta a esto.
const TRANSICION_RAPIDA_MS = 140;

export class SecuenciaJugar {
  /**
   * @param {import('./controladorAnimacion').ControladorAnimacion} controlador
   * @param {object} ganchos
   * @param {(fase: string) => void} ganchos.alFase  Se llama en cada cambio de fase.
   * @param {() => void} ganchos.alTerminar          Se llama UNA vez al final.
   */
  constructor(controlador, { alFase, alTerminar }) {
    this.controlador = controlador;
    this.alFase = alFase || (() => {});
    this.alTerminar = alTerminar || (() => {});
    this.fase = 'reposo';
    this.activa = false;
    this.terminada = false;
    this.restanteMs = 0;
  }

  /**
   * Arranca la secuencia. Devuelve false si ya estaba en marcha (se ignora
   * la segunda pulsación).
   * @param {{ reducirMovimiento?: boolean }} [opciones]  Si es true no hay
   *        animación: solo un fundido breve.
   */
  iniciar({ reducirMovimiento = false } = {}) {
    if (this.activa || this.terminada) return false;
    this.activa = true;

    if (reducirMovimiento) {
      this.irA('transicion', TRANSICION_RAPIDA_MS);
      return true;
    }
    this.irA('amenaza');
    this.controlador.pasarA('amenaza');
    return true;
  }

  /** Salta al fundido final (cualquier tecla o clic durante la secuencia). */
  saltar() {
    if (!this.activa || this.terminada || this.fase === 'transicion') return;
    this.irA('transicion', TRANSICION_RAPIDA_MS);
  }

  /** Detiene todo sin llamar a `alTerminar` (al salir de la pantalla). */
  cancelar() {
    this.activa = false;
    this.terminada = true;
  }

  /**
   * Reacciona a los eventos del controlador de animación.
   * Se pasa como `alEvento` al crear el controlador.
   */
  alEventoControlador(evento) {
    if (!this.activa || this.terminada) return;

    if (evento.tipo === 'marca' && evento.nombre === 'impacto' && this.fase === 'embestida') {
      this.irA('impacto');
      return;
    }
    if (evento.tipo !== 'estado') return;

    // "amenazando" es el estado de espera tras amenaza y tras siseo.
    if (evento.estado === 'amenazando' && this.fase === 'amenaza') {
      this.irA('siseo');
      this.controlador.pasarA('siseo');
    } else if (evento.estado === 'amenazando' && this.fase === 'siseo') {
      this.irA('embestida');
      this.controlador.pasarA('embestida');
    } else if (evento.estado === 'embestidaFinal' && this.fase !== 'transicion') {
      this.irA('transicion', TRANSICION_MS);
    }
  }

  /** Avanza el temporizador del fundido final. */
  actualizar(dtMs) {
    if (!this.activa || this.terminada || this.fase !== 'transicion') return;
    this.restanteMs -= dtMs;
    if (this.restanteMs > 0) return;

    this.terminada = true;
    this.activa = false;
    this.alTerminar();
  }

  irA(fase, duracionMs = 0) {
    this.fase = fase;
    this.restanteMs = duracionMs;
    this.alFase(fase);
  }
}
