// ============================================================================
// Motor de audio: efectos y música sintetizados con Web Audio
// ----------------------------------------------------------------------------
// Qué hace: fabrica TODO el sonido en tiempo real (no hay archivos de audio).
// No conoce React ni las reglas del juego: solo recibe órdenes sueltas como
// `efecto('manzana', { paso: combo })` o `ambiente('cueva')`. El contexto se
// inyecta, así que se puede probar con Node (ver /pruebas/audio.prueba.mjs).
//
// Recorrido del sonido
//   efectos y retumbar ─────────────────────────────→ bus de efectos ─┐
//   capas (base, tensión, peligro) + eco → filtro del modo → fundido  │
//     → atenuación (baja un momento en los efectos grandes)           │
//     → bus de música ────────────────────────────────────────────────┤
//   maestro (silencio) → paso bajo → compresor → salida → altavoz  ←──┘
//
// Conceptos
//  - VOZ:   una nota o un golpe de ruido. Se libera sola al terminar.
//  - PIEZA: la música en curso y por qué paso va. Las notas se programan con
//           el reloj de audio, un poco antes de que suenen (ver planificar).
//  - NIVEL: el peligro, 0..1. Abre las capas de tensión y el retumbar.
// ============================================================================

import { MODOS, PASOS_POR_COMPAS, PELIGRO, PIEZA, TENSION, frecuenciaDe } from './partituras.js';

// Planificador: cada cuánto mira y con cuánta antelación programa.
const INTERVALO_MS = 50;
const VENTANA_S = 0.2;

// Voces simultáneas, contando las ya programadas que aún no suenan. Las
// "apagándose" son las que ceden su sitio a otra nueva; la mitad de ese cupo
// se reserva a los efectos importantes (prioridad 3 o más).
export const TOPE_VOCES = { musica: 28, efectos: 16, apagandose: 12 };
const PRIORIDAD_ALTA = 3;

// Dos efectos iguales más juntos que esto suenan como uno solo.
const REPETICION_MINIMA_S = 0.03;

// Un efecto pedido mientras el contexto arranca aún vale durante este tiempo.
const ESPERA_ARRANQUE_MS = 300;

// Los efectos van por delante de la música (medido con OfflineAudioContext).
const REALCE_EFECTOS = 1.5;

const FUNDIDO_S = 0.4;
const CASI_CERO = 0.0001;

// Escala pentatónica menor de re, la misma tonalidad que la música.
const PENTATONICA = [0, 3, 5, 7, 10];
const PASO_MAXIMO = 8;

/** Frecuencia de un grado de la pentatónica, desde Re5. */
const gradoPentatonico = (grado) => {
  const semitonos = 12 * Math.floor(grado / PENTATONICA.length) + PENTATONICA[grado % PENTATONICA.length];
  return frecuenciaDe('D5') * 2 ** (semitonos / 12);
};

const limitar = (valor, minimo, maximo) => Math.min(maximo, Math.max(minimo, valor));

/** Rampa suave de 0 a 1 entre dos niveles de peligro. */
const entrada = (nivel, desde, hasta) => {
  const t = limitar((nivel - desde) / (hasta - desde), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Notas seguidas, separadas `cada` segundos. */
const arpegio = (s, notas, cada, comun, desde = 0) => {
  notas.split(' ').forEach((nota, i) => s.nota({ frecuencia: frecuenciaDe(nota), en: desde + i * cada, ...comun }));
};

/**
 * Efectos. Cada receta recibe `s` (con s.nota y s.ruido) y el paso del combo.
 *  - prioridad: quién cede su voz cuando no caben más (gana la más alta).
 *  - atenua:    segundos que la música baja para dejar sitio.
 */
const RECETAS = {
  manzana: {
    prioridad: 1,
    tocar(s, paso) {
      const grado = limitar(Math.floor(paso) || 0, 0, PASO_MAXIMO);
      s.ruido({ duracion: 0.035, volumen: 0.16, tipo: 'bandpass', corte: 1700 });
      s.nota({ frecuencia: gradoPentatonico(grado), duracion: 0.09, volumen: 0.17, onda: 'pulso25' });
      s.nota({ frecuencia: gradoPentatonico(grado + 2), en: 0.055, duracion: 0.15, volumen: 0.2 });
    },
  },
  oro: {
    prioridad: 1,
    tocar(s) {
      s.nota({ frecuencia: frecuenciaDe('A5'), duracion: 0.07, volumen: 0.13, onda: 'pulso25' });
      s.nota({ frecuencia: frecuenciaDe('D6'), en: 0.06, duracion: 0.26, volumen: 0.14, onda: 'pulso25' });
      s.nota({ frecuencia: frecuenciaDe('D6') * 2, en: 0.06, duracion: 0.16, volumen: 0.04, onda: 'sine' });
    },
  },
  cristal: {
    prioridad: 1,
    tocar(s) {
      // Parciales no armónicos: suena a vidrio y no a flauta.
      const base = frecuenciaDe('A5');
      s.nota({ frecuencia: base, duracion: 0.55, volumen: 0.14, onda: 'sine' });
      s.nota({ frecuencia: base * 2.76, duracion: 0.3, volumen: 0.05, onda: 'sine' });
      s.nota({ frecuencia: frecuenciaDe('E6'), en: 0.08, duracion: 0.5, volumen: 0.1, onda: 'sine' });
    },
  },
  carta: {
    prioridad: 1,
    tocar(s) {
      s.ruido({ duracion: 0.13, volumen: 0.14, tipo: 'bandpass', corte: 900, hasta: 3200, ataque: 0.03 });
      s.nota({ frecuencia: frecuenciaDe('A4'), en: 0.08, duracion: 0.16, volumen: 0.16 });
      s.nota({ frecuencia: frecuenciaDe('E5'), en: 0.13, duracion: 0.24, volumen: 0.16 });
    },
  },
  salida: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: frecuenciaDe('D3'), hasta: frecuenciaDe('A3'), duracion: 0.5, volumen: 0.16, onda: 'bajo', ataque: 0.05 });
      arpegio(s, 'D5 F5 A5 C6', 0.085, { duracion: 0.28, volumen: 0.14, onda: 'pulso25' }, 0.06);
    },
  },
  escudo: {
    prioridad: 2,
    tocar(s) {
      s.ruido({ duracion: 0.09, volumen: 0.2, tipo: 'bandpass', corte: 2400, hasta: 700 });
      s.nota({ frecuencia: frecuenciaDe('A4'), hasta: frecuenciaDe('D4'), duracion: 0.28, volumen: 0.2, onda: 'pulso50' });
      s.nota({ frecuencia: frecuenciaDe('A5') * 1.41, duracion: 0.22, volumen: 0.05, onda: 'sine' });
    },
  },
  habilidad: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: frecuenciaDe('D4'), hasta: frecuenciaDe('D5'), duracion: 0.24, volumen: 0.16, onda: 'pulso25', cuerpo: 0.6 });
      s.ruido({ duracion: 0.26, volumen: 0.1, tipo: 'bandpass', corte: 600, hasta: 3000, ataque: 0.08 });
      s.nota({ frecuencia: frecuenciaDe('A5'), en: 0.16, duracion: 0.22, volumen: 0.13 });
    },
  },
  nivel: {
    prioridad: 3,
    atenua: 0.8,
    tocar(s) {
      arpegio(s, 'F4 A4 C5 F5', 0.08, { duracion: 0.2, volumen: 0.15, onda: 'pulso25' });
      s.nota({ frecuencia: frecuenciaDe('A5'), en: 0.34, duracion: 0.55, volumen: 0.15, onda: 'pulso25', cuerpo: 0.4 });
      s.nota({ frecuencia: frecuenciaDe('F3'), en: 0.34, duracion: 0.55, volumen: 0.18, onda: 'bajo', cuerpo: 0.4 });
    },
  },
  muerte: {
    prioridad: 4,
    atenua: 1.3,
    tocar(s) {
      s.ruido({ duracion: 0.4, volumen: 0.3, tipo: 'lowpass', corte: 1400, hasta: 120 });
      arpegio(s, 'A4 G#4 F4 D4', 0.13, { duracion: 0.2, volumen: 0.17, onda: 'pulso50' });
      s.nota({ frecuencia: frecuenciaDe('D4'), hasta: frecuenciaDe('D2'), en: 0.5, duracion: 0.75, volumen: 0.24, onda: 'bajo', cuerpo: 0.3 });
    },
  },
  victoria: {
    prioridad: 4,
    atenua: 1.9,
    tocar(s) {
      // El motivo de la serpiente, ahora en fa mayor.
      arpegio(s, 'F4 G4 A4 C5', 0.12, { duracion: 0.2, volumen: 0.16, onda: 'pulso25' });
      arpegio(s, 'F5 E5', 0.18, { duracion: 0.22, volumen: 0.16, onda: 'pulso25' }, 0.5);
      s.nota({ frecuencia: frecuenciaDe('F5'), en: 0.88, duracion: 0.95, volumen: 0.17, onda: 'pulso25', cuerpo: 0.5, vibrato: true });
      s.nota({ frecuencia: frecuenciaDe('A4'), en: 0.88, duracion: 0.95, volumen: 0.13, cuerpo: 0.5 });
      s.nota({ frecuencia: frecuenciaDe('C3'), en: 0.5, duracion: 0.34, volumen: 0.18, onda: 'bajo' });
      s.nota({ frecuencia: frecuenciaDe('F3'), en: 0.88, duracion: 0.95, volumen: 0.2, onda: 'bajo', cuerpo: 0.4 });
    },
  },
  compra: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: frecuenciaDe('D3'), hasta: frecuenciaDe('A2'), duracion: 0.1, volumen: 0.2 });
      arpegio(s, 'F5 A5 D6', 0.065, { duracion: 0.16, volumen: 0.13, onda: 'pulso25' }, 0.03);
    },
  },
  cofre: {
    prioridad: 3,
    atenua: 0.8,
    tocar(s) {
      // Tapa que cruje y luego la luz del oro.
      s.nota({ frecuencia: 92, hasta: 150, duracion: 0.2, volumen: 0.17, onda: 'pulso12', ataque: 0.03 });
      s.ruido({ duracion: 0.07, volumen: 0.2, tipo: 'lowpass', corte: 700, en: 0.2 });
      arpegio(s, 'A4 D5 F5 A5 D6', 0.07, { duracion: 0.34, volumen: 0.12 }, 0.24);
    },
  },
  rescate: {
    prioridad: 3,
    atenua: 0.9,
    tocar(s) {
      arpegio(s, 'C5 F5', 0.14, { duracion: 0.24, volumen: 0.2 });
      s.nota({ frecuencia: frecuenciaDe('G5'), en: 0.28, duracion: 0.6, volumen: 0.2, cuerpo: 0.4, vibrato: true });
      s.nota({ frecuencia: frecuenciaDe('C4'), en: 0.28, duracion: 0.6, volumen: 0.13, cuerpo: 0.4 });
    },
  },
  pausa: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: frecuenciaDe('A4'), duracion: 0.09, volumen: 0.16 });
      s.nota({ frecuencia: frecuenciaDe('D4'), en: 0.07, duracion: 0.16, volumen: 0.18 });
    },
  },
};

/** Nombres válidos para `efecto()`. */
export const EFECTOS = Object.keys(RECETAS);

/** Contexto real del navegador, o null si no hay Web Audio. */
function contextoDelNavegador() {
  const Clase = globalThis.AudioContext || globalThis.webkitAudioContext;
  return Clase ? new Clase({ latencyHint: 'interactive' }) : null;
}

export class MotorAudio {
  /**
   * @param {object} [opciones]
   * @param {() => AudioContext|null} [opciones.crearContexto]
   *        Si devuelve null o falla, el motor se queda mudo pero nunca lanza.
   * @param {() => number} [opciones.azar]  Generador 0..1 (inyectable en pruebas).
   */
  constructor({ crearContexto = contextoDelNavegador, azar = Math.random } = {}) {
    this.crearContexto = crearContexto;
    this.azar = azar;
    this.contexto = null;
    this.sinAudio = false; // no hay Web Audio, o el motor ya se destruyó
    this.suspendido = false;

    this.volumenes = { musica: 0.6, efectos: 0.8, silencio: false };
    this.modo = 'silencio'; // el modo pedido; el que suena es pieza.modo
    this.pieza = null;
    this.libreDesde = 0; // hasta entonces aún se apaga la pieza anterior
    this.temporizador = null;

    this.nivel = 0;
    this.nivelAplicado = 0;
    this.retumbar = null;

    this.voces = { musica: new Set(), efectos: new Set(), apagandose: new Set(), retumbar: new Set() };
    this.ultimaVez = {};
    this.pendiente = null;
  }

  // --------------------------------------------------------------------------
  // Órdenes del juego
  // --------------------------------------------------------------------------

  /**
   * Crea o reanuda el contexto. Tiene que llamarse dentro de un toque o una
   * tecla (norma del navegador). Se puede llamar en todos: si ya suena, sale.
   */
  desbloquear() {
    if (this.sinAudio) return;
    if (!this.contexto) {
      try {
        this.contexto = this.crearContexto();
      } catch {
        this.contexto = null;
      }
      if (!this.contexto) {
        this.sinAudio = true;
        return;
      }
      this.montar();
      this.contexto.onstatechange = () => this.alCambiarEstado();
    }
    // Un toque significa que la app está delante, aunque se perdiera el aviso.
    if (this.suspendido || !this.sonando()) this.reanudar();
    else this.alCambiarEstado();
  }

  /** Volúmenes 0..1 y silencio general. Solo cambia lo que se le pasa. */
  ajustar({ musica, efectos, silencio } = {}) {
    if (Number.isFinite(musica)) this.volumenes.musica = limitar(musica, 0, 1);
    if (Number.isFinite(efectos)) this.volumenes.efectos = limitar(efectos, 0, 1);
    if (typeof silencio === 'boolean') this.volumenes.silencio = silencio;
    if (!this.contexto) return;

    const ahora = this.contexto.currentTime;
    const { buses, maestro } = this.nodos;
    // Al cuadrado: así el recorrido del mando se oye uniforme.
    buses.musica.gain.setTargetAtTime(this.volumenes.musica ** 2, ahora, 0.03);
    buses.efectos.gain.setTargetAtTime(this.volumenes.efectos ** 2, ahora, 0.03);
    maestro.gain.setTargetAtTime(this.volumenes.silencio ? 0 : 1, ahora, 0.03);
    this.aplicarPeligro(true);
  }

  /**
   * Toca un efecto de EFECTOS. Un nombre desconocido no hace nada.
   * @param {object} [opciones]
   * @param {number} [opciones.intensidad]  Volumen relativo, 0..1.5.
   * @param {number} [opciones.paso]        Combo: 'manzana' sube de tono.
   */
  efecto(nombre, { intensidad = 1, paso = 0 } = {}) {
    if (!Object.hasOwn(RECETAS, nombre) || !this.contexto || this.suspendido) return;
    if (!this.sonando()) {
      // Con el reloj parado las notas se amontonarían y saltarían todas
      // juntas: solo se recuerda la última, por si está a punto de arrancar.
      this.pendiente = { nombre, opciones: { intensidad, paso }, hora: Date.now() };
      return;
    }
    if (!this.audible('efectos') || !(intensidad > 0)) return;

    const ahora = this.contexto.currentTime;
    if (ahora - this.ultimaVez[nombre] < REPETICION_MINIMA_S) return;
    this.ultimaVez[nombre] = ahora;

    const receta = RECETAS[nombre];
    // Ligera variación, para que no canse al repetirse cientos de veces.
    const fuerza = REALCE_EFECTOS * Math.min(intensidad, 1.5) * (1 + (this.azar() - 0.5) * 0.16);
    const desafinar = (this.azar() - 0.5) * 14;
    const comun = { grupo: 'efectos', prioridad: receta.prioridad, destino: this.nodos.buses.efectos };
    receta.tocar({
      nota: ({ en = 0, volumen, ...datos }) => this.nota({ ...comun, desafinar, ...datos, tiempo: ahora + en, volumen: volumen * fuerza }),
      ruido: ({ en = 0, volumen, ...datos }) => this.ruido({ ...comun, ...datos, tiempo: ahora + en, volumen: volumen * fuerza }),
    }, paso);

    if (receta.atenua) {
      const { gain } = this.nodos.atenuacion;
      gain.cancelScheduledValues(ahora);
      gain.setTargetAtTime(0.3, ahora, 0.04);
      gain.setTargetAtTime(1, ahora + receta.atenua, 0.3);
    }
  }

  /**
   * Cambia la música: 'silencio', 'campamento', 'pradera', 'cueva', 'descanso'.
   * Entrar y salir de 'descanso' ocurre al compás; lo demás, con un fundido.
   * Fuera de 'pradera' y 'cueva' el peligro vuelve a 0.
   */
  ambiente(modo) {
    if (this.sinAudio || !Object.hasOwn(MODOS, modo) || modo === this.modo) return;
    this.modo = modo;
    if (!MODOS[modo].capas) this.nivel = 0;
    if (!this.sonando()) return; // se aplicará al arrancar
    this.aplicarPeligro(true);
    this.sincronizarMusica();
  }

  /**
   * Cercanía del derrumbe, 0..1. Se puede llamar en cada tic: solo toca los
   * nodos cuando el cambio se nota, y siempre con una transición suave.
   */
  peligro(nivel) {
    if (!Number.isFinite(nivel)) return;
    this.nivel = MODOS[this.modo].capas ? limitar(nivel, 0, 1) : 0;
    if (this.sonando()) this.aplicarPeligro();
  }

  /** La app pasa a segundo plano: se paran el reloj y el planificador. */
  suspender() {
    this.suspendido = true;
    this.pendiente = null;
    this.pararPlanificador();
    if (this.contexto && this.contexto.state !== 'closed') {
      Promise.resolve(this.contexto.suspend()).catch(() => {});
    }
  }

  /** La app vuelve a estar delante. */
  reanudar() {
    this.suspendido = false;
    if (!this.contexto || this.contexto.state === 'closed') return;
    // Si el navegador lo rechaza (falta un toque), lo arreglará desbloquear().
    Promise.resolve(this.contexto.resume()).then(() => this.alCambiarEstado()).catch(() => {});
  }

  /** Lo para y lo suelta todo. Es definitivo: para volver, crear otro motor. */
  destruir() {
    this.sinAudio = true;
    this.pendiente = null;
    this.pararPlanificador();
    this.pieza = null;
    if (!this.contexto) return;

    for (const grupo of Object.values(this.voces)) {
      for (const voz of [...grupo]) this.liberar(voz, true);
    }
    this.retumbar = null;
    for (const nodo of this.nodos.todos) nodo.disconnect();
    this.contexto.onstatechange = null;
    if (this.contexto.state !== 'closed') Promise.resolve(this.contexto.close()).catch(() => {});
    this.contexto = null;
    this.nodos = null;
  }

  // --------------------------------------------------------------------------
  // Montaje y estado
  // --------------------------------------------------------------------------

  /** true si el reloj de audio corre y la app está delante. */
  sonando() {
    return Boolean(this.contexto) && !this.suspendido && this.contexto.state === 'running';
  }

  /** true si ese bus ('musica' o 'efectos') tiene volumen. */
  audible(bus) {
    return !this.volumenes.silencio && this.volumenes[bus] > 0;
  }

  /** Crea los nodos fijos, que viven tanto como el motor. */
  montar() {
    const c = this.contexto;
    const todos = [];
    const guardar = (nodo) => { todos.push(nodo); return nodo; };
    const ganancia = (valor) => {
      const nodo = guardar(c.createGain());
      nodo.gain.value = valor;
      return nodo;
    };
    const pasoBajo = (corte) => {
      const nodo = guardar(c.createBiquadFilter());
      nodo.type = 'lowpass';
      nodo.frequency.value = corte;
      nodo.Q.value = 0.5;
      return nodo;
    };

    const { musica, efectos, silencio } = this.volumenes;
    const maestro = ganancia(silencio ? 0 : 1);
    const calidez = pasoBajo(8500);
    const compresor = guardar(c.createDynamicsCompressor());
    compresor.threshold.value = -12;
    compresor.knee.value = 8;
    compresor.ratio.value = 12;
    compresor.attack.value = 0.003;
    compresor.release.value = 0.16;
    // El compresor del navegador sube el volumen por su cuenta: se compensa.
    const salida = ganancia(0.7);
    maestro.connect(calidez);
    calidez.connect(compresor);
    compresor.connect(salida);
    salida.connect(c.destination);

    const buses = { musica: ganancia(musica ** 2), efectos: ganancia(efectos ** 2) };
    buses.musica.connect(maestro);
    buses.efectos.connect(maestro);

    const atenuacion = ganancia(1);
    const fundido = ganancia(0);
    const filtro = pasoBajo(MODOS.silencio.corte);
    filtro.connect(fundido);
    fundido.connect(atenuacion);
    atenuacion.connect(buses.musica);

    const capas = { base: ganancia(1), tension: ganancia(0), peligro: ganancia(0) };
    for (const capa of Object.values(capas)) capa.connect(filtro);

    // Eco de la melodía: retardo con realimentación corta y apagada.
    const eco = ganancia(0);
    const retardo = guardar(c.createDelay(1));
    retardo.delayTime.value = 0.36;
    const colaEco = pasoBajo(1800);
    const realimentacion = ganancia(0.35);
    eco.connect(retardo);
    retardo.connect(colaEco);
    colaEco.connect(realimentacion);
    realimentacion.connect(retardo);
    colaEco.connect(filtro);

    this.nodos = { todos, maestro, buses, atenuacion, fundido, filtro, capas, eco };
    this.ondas = {
      pulso50: this.crearPulso(0.5),
      pulso25: this.crearPulso(0.25),
      pulso12: this.crearPulso(0.125),
      // Con armónicos, para que el bajo se oiga en el altavoz de un móvil.
      bajo: this.crearOnda([1, 0.5, 0.32, 0.18, 0.1, 0.05]),
    };
    this.ruidos = { blanco: this.crearRuidoBlanco(), derrumbe: this.crearRuidoDerrumbe() };
  }

  /** Reacciona al arranque o la parada del contexto (también si es externa). */
  alCambiarEstado() {
    if (this.sinAudio) return;
    if (!this.sonando()) {
      this.pararPlanificador();
      return;
    }
    if (this.temporizador === null) {
      this.aplicarPeligro(true);
      this.sincronizarMusica();
    }
    const espera = this.pendiente;
    this.pendiente = null;
    if (espera && Date.now() - espera.hora < ESPERA_ARRANQUE_MS) this.efecto(espera.nombre, espera.opciones);
  }

  // --------------------------------------------------------------------------
  // Timbres
  // --------------------------------------------------------------------------

  crearOnda(armonicos) {
    const senos = Float32Array.from([0, ...armonicos]);
    return this.contexto.createPeriodicWave(new Float32Array(senos.length), senos);
  }

  /** Onda de pulso con pocos armónicos: carácter de consola, sin aristas. */
  crearPulso(ancho) {
    const cosenos = new Float32Array(22);
    for (let n = 1; n < cosenos.length; n += 1) {
      cosenos[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * ancho) * Math.exp(-n / 12);
    }
    return this.contexto.createPeriodicWave(cosenos, new Float32Array(cosenos.length));
  }

  crearRuidoBlanco() {
    const { sampleRate } = this.contexto;
    const buffer = this.contexto.createBuffer(1, sampleRate, sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < datos.length; i += 1) datos[i] = Math.random() * 2 - 1;
    return buffer;
  }

  /** Tres segundos de ruido grave con temblor, en bucle sin costura. */
  crearRuidoDerrumbe() {
    const { sampleRate } = this.contexto;
    const largo = sampleRate * 3;
    const mezcla = Math.floor(sampleRate / 4);
    const crudo = new Float32Array(largo + mezcla);
    let acumulado = 0;
    for (let i = 0; i < crudo.length; i += 1) {
      acumulado = (acumulado + 0.04 * (Math.random() * 2 - 1)) / 1.02;
      crudo[i] = acumulado * 5;
    }
    const buffer = this.contexto.createBuffer(1, largo, sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < largo; i += 1) {
      // El principio se funde con lo que vendría después del final.
      const t = Math.min(1, i / mezcla);
      const muestra = t < 1 ? crudo[i] * Math.sqrt(t) + crudo[largo + i] * Math.sqrt(1 - t) : crudo[i];
      // Ciclos enteros por vuelta: el temblor también encaja en el bucle.
      const vuelta = (2 * Math.PI * i) / largo;
      datos[i] = muestra * (0.7 + 0.2 * Math.sin(vuelta * 7) + 0.1 * Math.sin(vuelta * 17));
    }
    return buffer;
  }

  // --------------------------------------------------------------------------
  // Voces
  // --------------------------------------------------------------------------

  /**
   * Una nota con envolvente.
   *  - hasta:   si se indica, el tono se desliza hasta esa frecuencia.
   *  - cuerpo:  fracción de la duración que se sostiene antes de caer.
   *  - vibrato: balanceo suave en las notas largas.
   */
  nota({ frecuencia, hasta, onda = 'triangle', desafinar = 0, vibrato = false, ...voz }) {
    if (!this.hacerHueco(voz.grupo, voz.prioridad)) return;
    const { tiempo, duracion } = voz;
    const oscilador = this.contexto.createOscillator();
    if (this.ondas[onda]) oscilador.setPeriodicWave(this.ondas[onda]);
    else oscilador.type = onda;
    oscilador.frequency.setValueAtTime(frecuencia, tiempo);
    if (hasta) oscilador.frequency.exponentialRampToValueAtTime(hasta, tiempo + duracion);
    oscilador.detune.setValueAtTime(desafinar, tiempo);
    if (vibrato) {
      let signo = 1;
      for (let t = 0.22; t < duracion; t += 0.09) {
        oscilador.detune.linearRampToValueAtTime(desafinar + 9 * signo, tiempo + t);
        signo = -signo;
      }
    }
    oscilador.start(tiempo);
    this.emitir(oscilador, [], voz);
  }

  /** Un golpe de ruido filtrado (percusión, roces, crujidos). */
  ruido({ tipo, corte, hasta, ...voz }) {
    if (!this.hacerHueco(voz.grupo, voz.prioridad)) return;
    const { tiempo, duracion } = voz;
    const fuente = this.contexto.createBufferSource();
    fuente.buffer = this.ruidos.blanco;
    fuente.loop = true;
    const filtro = this.contexto.createBiquadFilter();
    filtro.type = tipo;
    filtro.Q.value = 0.9;
    filtro.frequency.setValueAtTime(corte, tiempo);
    if (hasta) filtro.frequency.exponentialRampToValueAtTime(hasta, tiempo + duracion);
    fuente.connect(filtro);
    // Cada golpe empieza en un punto distinto del ruido: nunca es idéntico.
    fuente.start(tiempo, this.azar() * 0.9);
    this.emitir(fuente, [filtro], voz);
  }

  /** Pone la envolvente a una fuente, la conecta y la registra como voz. */
  emitir(fuente, filtros, { tiempo, duracion, volumen, destino, eco, grupo, prioridad = 0, ataque = 0.005, cuerpo = 0 }) {
    const ganancia = this.contexto.createGain();
    const fin = tiempo + duracion;
    const subida = Math.min(ataque, duracion / 3);
    ganancia.gain.setValueAtTime(0, tiempo);
    ganancia.gain.linearRampToValueAtTime(volumen, tiempo + subida);
    if (cuerpo > 0) ganancia.gain.linearRampToValueAtTime(volumen * 0.75, tiempo + Math.max(subida, duracion * cuerpo));
    ganancia.gain.exponentialRampToValueAtTime(CASI_CERO, fin);

    (filtros.at(-1) || fuente).connect(ganancia);
    ganancia.connect(destino);
    if (eco) ganancia.connect(eco);

    const voz = { fuente, ganancia, nodos: [fuente, ...filtros, ganancia], grupo, prioridad, inicio: tiempo, fin: fin + 0.02 };
    fuente.onended = () => this.liberar(voz);
    fuente.stop(voz.fin);
    this.voces[grupo].add(voz);
  }

  /** Suelta los nodos de una voz. Llamarla dos veces no hace daño. */
  liberar(voz, parar = false) {
    voz.fuente.onended = null;
    if (parar) voz.fuente.stop();
    for (const nodo of voz.nodos) nodo.disconnect();
    if (voz.grupo) this.voces[voz.grupo].delete(voz);
  }

  /** Busca sitio para otra voz. Devuelve false si no cabe. */
  hacerHueco(grupo, prioridad = 0) {
    const vivas = this.voces[grupo];
    if (vivas.size < TOPE_VOCES[grupo]) return true;

    // Red de seguridad: voces acabadas cuyo aviso de fin no llegó.
    const ahora = this.contexto.currentTime;
    for (const voz of [...vivas, ...this.voces.apagandose]) if (voz.fin + 0.5 < ahora) this.liberar(voz);
    if (vivas.size < TOPE_VOCES[grupo]) return true;
    if (grupo === 'musica') return false;

    // Cede la menos importante y, entre iguales, la más antigua.
    let elegida = null;
    for (const voz of vivas) if (!elegida || voz.prioridad < elegida.prioridad) elegida = voz;
    if (elegida.prioridad > prioridad) return false;
    if (elegida.inicio > ahora) {
      this.liberar(elegida, true); // todavía no sonaba: no puede dar un clic
      return true;
    }
    const cupo = prioridad >= PRIORIDAD_ALTA ? TOPE_VOCES.apagandose : TOPE_VOCES.apagandose / 2;
    if (this.voces.apagandose.size >= cupo) return false;
    const { gain } = elegida.ganancia;
    if (gain.cancelAndHoldAtTime) {
      gain.cancelAndHoldAtTime(ahora);
    } else {
      const valor = gain.value;
      gain.cancelScheduledValues(ahora);
      gain.setValueAtTime(valor, ahora);
    }
    gain.setTargetAtTime(0, ahora, 0.008);
    vivas.delete(elegida);
    elegida.grupo = 'apagandose';
    elegida.fin = ahora + 0.05;
    elegida.fuente.stop(elegida.fin);
    this.voces.apagandose.add(elegida);
    return true;
  }

  // --------------------------------------------------------------------------
  // Peligro
  // --------------------------------------------------------------------------

  /** Lleva el nivel de peligro a las capas y al retumbar. */
  aplicarPeligro(forzar = false) {
    const cambio = Math.abs(this.nivel - this.nivelAplicado);
    const enElBorde = this.nivel === 0 || this.nivel === 1;
    if (!forzar && (cambio === 0 || (cambio < 0.01 && !enElBorde))) return;
    this.nivelAplicado = this.nivel;

    const ahora = this.contexto.currentTime;
    const { capas } = this.nodos;
    capas.tension.gain.setTargetAtTime(this.fuerzaDe('tension'), ahora, 0.35);
    capas.peligro.gain.setTargetAtTime(this.fuerzaDe('peligro'), ahora, 0.35);
    this.aplicarRetumbar(ahora);
  }

  /** Cuánto suena cada capa con el peligro actual, 0..1. */
  fuerzaDe(capa) {
    return capa === 'tension' ? entrada(this.nivel, 0.12, 0.5) : entrada(this.nivel, 0.5, 0.9);
  }

  /** El derrumbe: ruido grave que crece y se aclara. Solo existe si se oye. */
  aplicarRetumbar(ahora) {
    const nivel = this.audible('efectos') ? this.nivel : 0;
    if (!this.retumbar) {
      if (nivel < 0.03) return;
      const fuente = this.contexto.createBufferSource();
      fuente.buffer = this.ruidos.derrumbe;
      fuente.loop = true;
      const filtro = this.contexto.createBiquadFilter();
      filtro.type = 'lowpass';
      filtro.frequency.value = 100;
      const ganancia = this.contexto.createGain();
      ganancia.gain.value = 0;
      fuente.connect(filtro);
      filtro.connect(ganancia);
      ganancia.connect(this.nodos.buses.efectos);
      fuente.start(ahora);
      this.retumbar = { fuente, filtro, ganancia, nodos: [fuente, filtro, ganancia], grupo: 'retumbar' };
      this.voces.retumbar.add(this.retumbar);
    }

    const { fuente, filtro, ganancia } = this.retumbar;
    if (nivel < 0.01) {
      const viejo = this.retumbar;
      this.retumbar = null;
      ganancia.gain.setTargetAtTime(0, ahora, 0.15);
      fuente.onended = () => this.liberar(viejo);
      fuente.stop(ahora + 1.2);
      return;
    }
    ganancia.gain.setTargetAtTime(0.2 * nivel ** 1.3, ahora, 0.2);
    // Al subir asoman los medios: un móvil no reproduce lo más grave.
    filtro.frequency.setTargetAtTime(100 + 340 * nivel, ahora, 0.2);
  }

  // --------------------------------------------------------------------------
  // Música
  // --------------------------------------------------------------------------

  /** Hace que la pieza en curso corresponda al modo pedido. */
  sincronizarMusica() {
    const { modo, pieza } = this;
    const ahora = this.contexto.currentTime;

    if (modo === 'silencio') {
      if (pieza) this.apagarPieza(ahora);
      this.pieza = null;
      this.pararPlanificador();
      return;
    }

    if (!pieza) {
      this.empezarPieza(Math.max(ahora + 0.06, this.libreDesde));
    } else if (pieza.modo === modo) {
      pieza.pendiente = null;
      this.aplicarFiltro(modo, ahora);
    } else if (modo === 'descanso' || pieza.modo === 'descanso') {
      // Misma música sin cortes: el cambio entra en el próximo compás.
      pieza.pendiente = modo;
      this.aplicarFiltro(modo === 'descanso' ? modo : pieza.modo, ahora);
    } else {
      this.apagarPieza(ahora);
      this.empezarPieza(this.libreDesde);
    }
    this.arrancarPlanificador();
  }

  empezarPieza(tiempo) {
    const { modo } = this;
    const arreglo = MODOS[modo].hereda ? MODOS.pradera : MODOS[modo];
    this.pieza = { modo, arreglo, pendiente: null, compas: 0, paso: 0, siguiente: tiempo, duracionPaso: 0 };
    this.medirPaso();
    this.nodos.fundido.gain.setTargetAtTime(1, tiempo, 0.06);
    this.aplicarFiltro(modo, tiempo);
  }

  /** Fundido de salida; al acabar corta las notas largas que queden. */
  apagarPieza(ahora) {
    const corte = ahora + FUNDIDO_S;
    this.libreDesde = corte;
    const { gain } = this.nodos.fundido;
    gain.cancelScheduledValues(ahora);
    gain.setTargetAtTime(0, ahora, FUNDIDO_S / 6);
    for (const voz of [...this.voces.musica]) {
      if (voz.inicio > ahora) {
        this.liberar(voz, true);
      } else if (voz.fin > corte) {
        voz.fin = corte;
        voz.fuente.stop(corte);
      }
    }
  }

  aplicarFiltro(modo, tiempo) {
    const { filtro, eco } = this.nodos;
    const { arreglo } = this.pieza;
    filtro.frequency.cancelScheduledValues(this.contexto.currentTime);
    filtro.frequency.setTargetAtTime(MODOS[modo].corte, tiempo, 0.15);
    eco.gain.cancelScheduledValues(this.contexto.currentTime);
    eco.gain.setTargetAtTime(arreglo.melodia.eco, tiempo, 0.1);
  }

  /** Duración del paso. Con peligro la pieza se acelera hasta un 8 %. */
  medirPaso() {
    const { arreglo } = this.pieza;
    this.pieza.duracionPaso = 60 / arreglo.tempo / 4 / (1 + 0.08 * this.nivel);
  }

  arrancarPlanificador() {
    if (this.temporizador !== null) return;
    this.temporizador = setInterval(() => this.planificar(), INTERVALO_MS);
    this.planificar();
  }

  pararPlanificador() {
    if (this.temporizador !== null) clearInterval(this.temporizador);
    this.temporizador = null;
  }

  /** Programa los pasos que caen dentro de la ventana de antelación. */
  planificar() {
    const { pieza } = this;
    if (!pieza || !this.sonando()) return;
    const ahora = this.contexto.currentTime;

    // Si el reloj se adelantó (temporizador frenado), los pasos perdidos se
    // saltan en silencio; tocarlos ahora sería un golpe de notas juntas.
    if (pieza.siguiente < ahora) {
      const perdidos = Math.ceil((ahora - pieza.siguiente) / pieza.duracionPaso);
      const posicion = pieza.compas * PASOS_POR_COMPAS + pieza.paso + perdidos;
      pieza.compas = Math.floor(posicion / PASOS_POR_COMPAS) % PIEZA.length;
      pieza.paso = posicion % PASOS_POR_COMPAS;
      pieza.siguiente += perdidos * pieza.duracionPaso;
    }

    while (pieza.siguiente < ahora + VENTANA_S) {
      if (pieza.paso === 0) this.empezarCompas();
      if (this.audible('musica')) this.tocarPaso();
      pieza.siguiente += pieza.duracionPaso;
      pieza.paso += 1;
      if (pieza.paso === PASOS_POR_COMPAS) {
        pieza.paso = 0;
        pieza.compas = (pieza.compas + 1) % PIEZA.length;
      }
    }
  }

  /** En la barra de compás entran los cambios de modo y de velocidad. */
  empezarCompas() {
    const { pieza } = this;
    if (pieza.pendiente) {
      pieza.modo = pieza.pendiente;
      pieza.pendiente = null;
      if (!MODOS[pieza.modo].hereda) pieza.arreglo = MODOS[pieza.modo];
      this.aplicarFiltro(pieza.modo, pieza.siguiente);
    }
    this.medirPaso();
  }

  /** Toca todo lo que cae en el paso actual, capa por capa. */
  tocarPaso() {
    const { pieza } = this;
    const { capas, eco } = this.nodos;
    const { arreglo, paso, duracionPaso, siguiente: tiempo } = pieza;
    const compas = PIEZA[pieza.compas];
    const comun = { grupo: 'musica', tiempo };
    const { melodia, arpegio: acompanamiento, bajo, escobilla } = arreglo;

    // --- Base ---
    const nota = pieza.compas < melodia.compases && compas.melodia.find((n) => n.paso === paso);
    if (nota) {
      const duracion = nota.pasos * duracionPaso * 0.95;
      this.nota({
        ...comun, destino: capas.base, eco, frecuencia: nota.frecuencia * melodia.octava, onda: melodia.onda,
        duracion, volumen: melodia.volumen * (0.94 + this.azar() * 0.12), ataque: 0.012, cuerpo: 0.55, vibrato: duracion > 0.4,
      });
    }
    const grado = acompanamiento.patron[paso];
    if (grado !== '.') {
      this.nota({
        ...comun, destino: capas.base, frecuencia: compas.acorde[grado], onda: acompanamiento.onda,
        duracion: acompanamiento.pasos * duracionPaso, volumen: acompanamiento.volumen * (0.88 + this.azar() * 0.24),
      });
    }
    for (const [cuando, cual, pasos] of bajo.notas) {
      if (cuando !== paso) continue;
      this.nota({
        ...comun, destino: capas.base, frecuencia: compas.bajo[cual], onda: 'bajo',
        duracion: pasos * duracionPaso, volumen: bajo.volumen, ataque: 0.01, cuerpo: 0.3,
      });
    }
    const golpe = (patron) => ({ x: 1, o: 0.5 })[patron[paso]] || 0;
    if (escobilla && pieza.modo !== 'descanso' && golpe(escobilla)) {
      this.ruido({ ...comun, destino: capas.base, tipo: 'highpass', corte: 4500, duracion: 0.05, volumen: 0.05 * golpe(escobilla) });
    }

    // --- Tensión --- (una capa cerrada no gasta voces)
    if (this.fuerzaDe('tension') > 0) {
      const destino = capas.tension;
      const pulso = TENSION.pulso[paso];
      if (pulso !== '.') {
        this.nota({ ...comun, destino, frecuencia: compas.bajo[pulso] * 2, onda: 'pulso25', duracion: 0.11, volumen: 0.1 });
      }
      if (golpe(TENSION.bombo)) {
        this.nota({ ...comun, destino, frecuencia: 150, hasta: 48, duracion: 0.16, volumen: 0.34 * golpe(TENSION.bombo) });
      }
      if (golpe(TENSION.cascabel)) {
        this.ruido({ ...comun, destino, tipo: 'bandpass', corte: 5200, duracion: 0.045, volumen: 0.12 * golpe(TENSION.cascabel) });
      }
    }

    // --- Peligro ---
    if (this.fuerzaDe('peligro') > 0) {
      const destino = capas.peligro;
      const roce = PELIGRO.roce[paso] === '1' ? 2 ** (1 / 12) : 1;
      this.nota({ ...comun, destino, frecuencia: compas.bajo[0] * 4 * roce, onda: 'pulso12', duracion: 0.085, volumen: 0.07 });
      if (golpe(PELIGRO.tambor)) {
        this.nota({ ...comun, destino, frecuencia: 210, hasta: 85, duracion: 0.13, volumen: 0.26 * golpe(PELIGRO.tambor) });
        this.ruido({ ...comun, destino, tipo: 'lowpass', corte: 1600, duracion: 0.07, volumen: 0.14 * golpe(PELIGRO.tambor) });
      }
    }
  }
}
