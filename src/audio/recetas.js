// ============================================================================
// Recetas: los efectos de sonido como datos
// ----------------------------------------------------------------------------
// Cada receta recibe `s` (s.nota, s.ruido, s.azar, s.armonia), un `paso` y,
// las que se estiran, los segundos que `dura`.
//  - prioridad: quién cede su voz cuando no caben más (gana la más alta).
//      0 interfaz · 1 frecuente · 2 acción · 3 aviso o premio · 4 momento único
//  - atenua:    segundos que la música baja para dejar sitio.
//  - calla:     corta antes los efectos cotidianos.
//
// Vocabulario (para que se entiendan sin mirar)
//  - Sube y es pentatónico = bueno.   Baja = se pierde o se cierra algo.
//  - Nota que sube de re a sol# (tritono) = embiste el jefe. Nada más lo usa.
//  - Ruido grave = el derrumbe.       Parciales de vidrio = cristal, escudo.
//  - Todo lleva energía por encima de 350 Hz: un móvil no da menos.
// ============================================================================
import { frecuenciaDe } from './partituras.js';

// Escala pentatónica menor de re: encaja en todas las piezas.
const PENTATONICA = [0, 3, 5, 7, 10];
const PASO_MAXIMO = 8;

/**
 * Frecuencia de un grado de la pentatónica, desde Re5. Si el acorde que suena
 * lleva fa# o do#, esa nota sube medio tono para no chocar con él.
 */
const gradoPentatonico = (grado, armonia) => {
  const escala = PENTATONICA.map((n) => ((n === 3 && armonia?.mayor) || (n === 10 && armonia?.sensible) ? n + 1 : n));
  const semitonos = 12 * Math.floor(grado / escala.length) + escala[grado % escala.length];
  return frecuenciaDe('D5') * 2 ** (semitonos / 12);
};

/** Paso de combo entero, entre 0 y el tope. */
const pasoDe = (paso) => Math.min(PASO_MAXIMO, Math.max(0, Math.floor(paso) || 0));

/** Notas seguidas, separadas `cada` segundos. */
const arpegio = (s, notas, cada, comun, desde = 0) => {
  notas.split(' ').forEach((nota, i) => s.nota({ frecuencia: frecuenciaDe(nota), en: desde + i * cada, ...comun }));
};

const n = frecuenciaDe;

/**
 * Choque contra piedra, seco. Lo comparten Hondón y sus crías.
 * `agudo` multiplica el tono: cuanto más alto, más pequeño suena.
 */
const chocar = (s, agudo, fuerza) => {
  s.nota({ frecuencia: 280 * agudo, hasta: 62 * agudo, duracion: 0.2 / Math.sqrt(agudo), volumen: 0.36 * fuerza, onda: 'trompa' });
  s.ruido({ duracion: 0.12 / Math.sqrt(agudo), volumen: 0.5 * fuerza, tipo: 'bandpass', corte: 1500 * Math.sqrt(agudo), hasta: 500 * agudo });
};

/** Cierre de un linaje en su plenitud: la quinta y la octava, sostenidas. */
const plenitud = (s, onda) => {
  s.nota({ frecuencia: n('D6'), en: 0.3, duracion: 0.8, volumen: 0.12, onda, cuerpo: 0.4, vibrato: true });
  s.nota({ frecuencia: n('A4'), en: 0.3, duracion: 0.8, volumen: 0.1, onda: 'cana', cuerpo: 0.4 });
  s.nota({ frecuencia: n('D3'), en: 0.3, duracion: 0.8, volumen: 0.16, onda: 'bajo', cuerpo: 0.4 });
};

/** Campanilla de tres notas que se frena: así se oye cuánto mareo queda. */
const marear = (s, notas, dura, volumen) => {
  [0, 0.22, 0.46, 0.74].forEach((parte, vuelta) => {
    const hueco = (0.045 + vuelta * 0.02) * dura;
    notas.forEach((nota, i) => {
      s.nota({ frecuencia: n(nota), en: parte * dura + i * hueco, duracion: 0.18, volumen, onda: 'vidrio' });
    });
  });
};

export const RECETAS = {
  // --------------------------------------------------------------- comida
  manzana: {
    prioridad: 1,
    tocar(s, paso) {
      const grado = pasoDe(paso);
      // El mordisco cambia un poco de color cada vez; el tono, nunca.
      s.ruido({ duracion: 0.035, volumen: 0.26, tipo: 'bandpass', corte: 1350 + 800 * s.azar() });
      s.nota({ frecuencia: gradoPentatonico(grado, s.armonia), duracion: 0.09, volumen: 0.23, onda: 'pulso25' });
      s.nota({ frecuencia: gradoPentatonico(grado + 2, s.armonia), en: 0.055, duracion: 0.17, volumen: 0.27, onda: 'madera' });
    },
  },
  oro: {
    prioridad: 2,
    tocar(s, paso) {
      // Moneda: dos notas brillantes que también suben con la racha.
      const grado = pasoDe(paso);
      s.ruido({ duracion: 0.03, volumen: 0.22, tipo: 'bandpass', corte: 3200 });
      s.nota({ frecuencia: gradoPentatonico(grado + 3, s.armonia), duracion: 0.07, volumen: 0.24, onda: 'pulso25' });
      s.nota({ frecuencia: gradoPentatonico(grado + 5, s.armonia), en: 0.06, duracion: 0.3, volumen: 0.18, onda: 'pulso25', cuerpo: 0.2 });
      s.nota({ frecuencia: gradoPentatonico(grado + 5, s.armonia) * 2, en: 0.06, duracion: 0.2, volumen: 0.06, onda: 'sine' });
    },
  },
  cristal: {
    prioridad: 2,
    tocar(s) {
      // Parciales no armónicos: suena a vidrio y no a flauta.
      const base = n('A5');
      s.nota({ frecuencia: base, duracion: 0.55, volumen: 0.17, onda: 'sine' });
      s.nota({ frecuencia: base * 2.76, duracion: 0.3, volumen: 0.06, onda: 'sine' });
      s.nota({ frecuencia: n('E6'), en: 0.08, duracion: 0.5, volumen: 0.12, onda: 'sine' });
    },
  },
  aparece: {
    prioridad: 1,
    tocar(s, paso) {
      // Brota una manzana especial: 0 dorada, 1 cristal.
      const onda = paso ? 'vidrio' : 'pulso25';
      s.nota({ frecuencia: gradoPentatonico(3, s.armonia), duracion: 0.07, volumen: 0.1, onda });
      s.nota({ frecuencia: gradoPentatonico(6, s.armonia), en: 0.07, duracion: 0.16, volumen: 0.1, onda });
    },
  },
  rachaSube: {
    prioridad: 2,
    tocar(s, paso) {
      // Un peldaño de multiplicador (1: x2, 2: x3, 3: x5, 4: x10).
      const grado = Math.min(4, Math.max(1, Math.floor(paso) || 1));
      for (let i = 0; i <= grado; i += 1) {
        s.nota({ frecuencia: gradoPentatonico(grado + i, s.armonia), en: 0.09 + i * 0.05, duracion: 0.2, volumen: 0.17, onda: 'pulso25' });
      }
      s.ruido({ en: 0.06, duracion: 0.22, volumen: 0.1, tipo: 'highpass', corte: 3500, ataque: 0.1 });
    },
  },
  rachaPierde: {
    prioridad: 1,
    tocar(s) {
      s.nota({ frecuencia: n('A4'), hasta: n('F4'), duracion: 0.16, volumen: 0.12 });
      s.nota({ frecuencia: n('F4'), hasta: n('D4'), en: 0.1, duracion: 0.2, volumen: 0.12 });
    },
  },

  // --------------------------------------------------------------- cartas
  oferta: {
    prioridad: 2,
    tocar(s) {
      // Tres cartas que caen sobre la mesa.
      for (let i = 0; i < 3; i += 1) {
        s.ruido({ en: i * 0.07, duracion: 0.05, volumen: 0.24, tipo: 'bandpass', corte: 1300 + i * 450 });
        s.nota({ frecuencia: gradoPentatonico(i * 2, s.armonia), en: i * 0.07, duracion: 0.2, volumen: 0.14, onda: 'madera' });
      }
    },
  },
  carta: {
    prioridad: 2,
    tocar(s) {
      s.ruido({ duracion: 0.13, volumen: 0.2, tipo: 'bandpass', corte: 900, hasta: 3200, ataque: 0.03 });
      s.nota({ frecuencia: n('A4'), en: 0.08, duracion: 0.16, volumen: 0.23 });
      s.nota({ frecuencia: n('E5'), en: 0.13, duracion: 0.3, volumen: 0.24, cuerpo: 0.2 });
    },
  },

  // ------------------------------------------------------------- linajes
  // El motivo de la serpiente (re-mi-fa-LA) en cuatro materiales. `paso` es el
  // rango: 1 despierta, 2 llega a su plenitud y añade la octava.
  linajeDorado: {
    prioridad: 4,
    atenua: 1,
    tocar(s, paso) {
      arpegio(s, 'D5 E5 F5', 0.08, { duracion: 0.16, volumen: 0.15, onda: 'pulso25' });
      s.nota({ frecuencia: n('A5'), en: 0.24, duracion: 0.6, volumen: 0.14, onda: 'pulso25', cuerpo: 0.3, vibrato: true });
      arpegio(s, 'A6 D7', 0.09, { duracion: 0.2, volumen: 0.05, onda: 'sine' }, 0.3);
      if (paso >= 2) plenitud(s, 'pulso25');
    },
  },
  linajeViento: {
    prioridad: 4,
    atenua: 1,
    tocar(s, paso) {
      // Una ráfaga que sube y trae el motivo.
      s.ruido({ duracion: 0.75, volumen: 0.22, tipo: 'bandpass', corte: 500, hasta: 3600, ataque: 0.3 });
      arpegio(s, 'D5 E5 F5', 0.07, { duracion: 0.2, volumen: 0.12, onda: 'cana' }, 0.12);
      s.nota({ frecuencia: n('F5'), hasta: n('A5'), en: 0.33, duracion: 0.6, volumen: 0.12, onda: 'cana', cuerpo: 0.4 });
      if (paso >= 2) plenitud(s, 'cana');
    },
  },
  linajePiedra: {
    prioridad: 4,
    atenua: 1.1,
    tocar(s, paso) {
      // Cuatro losas que encajan, la última a plomo.
      ['D4', 'E4', 'F4', 'A4'].forEach((nota, i) => {
        s.nota({ frecuencia: n(nota), en: i * 0.12, duracion: i === 3 ? 0.6 : 0.16, volumen: 0.2, onda: 'trompa', cuerpo: i === 3 ? 0.3 : 0 });
        s.ruido({ en: i * 0.12, duracion: 0.05, volumen: 0.24 + i * 0.05, tipo: 'bandpass', corte: 1200 - i * 120 });
      });
      if (paso >= 2) plenitud(s, 'trompa');
    },
  },
  linajeMercader: {
    prioridad: 4,
    atenua: 1,
    tocar(s, paso) {
      // Monedas contadas deprisa, con un paso de baile.
      [['D5', 0], ['E5', 0.07], ['F5', 0.2], ['A5', 0.27]].forEach(([nota, en]) => {
        s.nota({ frecuencia: n(nota), en, duracion: nota === 'A5' ? 0.5 : 0.14, volumen: 0.17, onda: 'vidrio' });
        s.ruido({ en, duracion: 0.025, volumen: 0.2, tipo: 'bandpass', corte: 3400 });
      });
      if (paso >= 2) plenitud(s, 'vidrio');
    },
  },

  // --------------------------------------------------------------- nivel
  cuenta: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: n('D5'), duracion: 0.09, volumen: 0.2, onda: 'madera' });
    },
  },
  ya: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: n('D5'), duracion: 0.1, volumen: 0.17, onda: 'pulso25' });
      s.nota({ frecuencia: n('A5'), en: 0.03, duracion: 0.26, volumen: 0.2, onda: 'pulso25', cuerpo: 0.2 });
    },
  },
  salida: {
    prioridad: 3,
    atenua: 0.35,
    tocar(s) {
      s.nota({ frecuencia: n('D3'), hasta: n('A3'), duracion: 0.5, volumen: 0.18, onda: 'bajo', ataque: 0.05 });
      arpegio(s, 'D5 F5 A5 C6', 0.085, { duracion: 0.28, volumen: 0.18, onda: 'pulso25' }, 0.06);
    },
  },
  descenso: {
    prioridad: 2,
    tocar(s) {
      // La serpiente se desliza por la trampilla.
      s.ruido({ duracion: 0.7, volumen: 0.24, tipo: 'bandpass', corte: 2400, hasta: 350, ataque: 0.12 });
      s.nota({ frecuencia: n('A4'), hasta: n('D3'), duracion: 0.6, volumen: 0.14, onda: 'pulso50' });
    },
  },
  nivel: {
    prioridad: 4,
    atenua: 0.8,
    tocar(s) {
      arpegio(s, 'F4 A4 C5 F5', 0.08, { duracion: 0.2, volumen: 0.15, onda: 'pulso25' });
      s.nota({ frecuencia: n('A5'), en: 0.34, duracion: 0.55, volumen: 0.15, onda: 'pulso25', cuerpo: 0.4 });
      s.nota({ frecuencia: n('F3'), en: 0.34, duracion: 0.55, volumen: 0.18, onda: 'bajo', cuerpo: 0.4 });
    },
  },
  aviso: {
    prioridad: 2,
    tocar(s) {
      // Piedrecillas sueltas: la fila va a caer.
      for (let i = 0; i < 4; i += 1) {
        s.ruido({ en: i * 0.13 + s.azar() * 0.05, duracion: 0.022, volumen: 0.3 + i * 0.06, tipo: 'bandpass', corte: 1500 + 900 * s.azar() });
      }
    },
  },
  roce: {
    prioridad: 2,
    tocar(s) {
      // La fila cayó pegada al cuerpo: chispa y suspiro. Se ha salvado.
      s.ruido({ en: 0.06, duracion: 0.16, volumen: 0.26, tipo: 'bandpass', corte: 4200, hasta: 1800 });
      s.nota({ frecuencia: n('A5'), en: 0.1, duracion: 0.2, volumen: 0.12, onda: 'pulso12' });
    },
  },
  bloque: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: 300, hasta: 190, duracion: 0.1, volumen: 0.24, onda: 'madera' });
      s.ruido({ duracion: 0.05, volumen: 0.22, tipo: 'bandpass', corte: 900 });
    },
  },
  tunel: {
    prioridad: 2,
    tocar(s) {
      // Entra por un lado y sale por el otro.
      s.nota({ frecuencia: n('A4'), hasta: n('D4'), duracion: 0.1, volumen: 0.17, onda: 'cana' });
      s.nota({ frecuencia: n('D5'), hasta: n('A5'), en: 0.1, duracion: 0.15, volumen: 0.17, onda: 'cana' });
    },
  },
  derrumbe: {
    prioridad: 3,
    tocar(s) {
      // Cae una fila de piedra: golpe y tres cascotes desordenados.
      s.nota({ frecuencia: 170, hasta: 60, duracion: 0.16, volumen: 0.2, onda: 'bajo' });
      s.ruido({ duracion: 0.22, volumen: 0.3, tipo: 'bandpass', corte: 900, hasta: 380 });
      for (let i = 0; i < 3; i += 1) {
        s.ruido({ en: 0.07 + i * 0.06 + s.azar() * 0.03, duracion: 0.03, volumen: 0.17, tipo: 'bandpass', corte: 1100 + 1300 * s.azar() });
      }
    },
  },
  lava: {
    prioridad: 3,
    tocar(s) {
      // Siseo que se apaga y dos burbujas.
      s.ruido({ duracion: 0.35, volumen: 0.1, tipo: 'highpass', corte: 2600, ataque: 0.05 });
      for (let i = 0; i < 2; i += 1) {
        const tono = 230 + 130 * s.azar();
        s.nota({ frecuencia: tono, hasta: tono * 2.1, en: 0.05 + i * 0.13, duracion: 0.08, volumen: 0.16, onda: 'cana' });
      }
    },
  },

  // --------------------------------------------------------- habilidades
  habilidad: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: n('D4'), hasta: n('D5'), duracion: 0.24, volumen: 0.16, onda: 'pulso25', cuerpo: 0.6 });
      s.ruido({ duracion: 0.26, volumen: 0.1, tipo: 'bandpass', corte: 600, hasta: 3000, ataque: 0.08 });
      s.nota({ frecuencia: n('A5'), en: 0.16, duracion: 0.22, volumen: 0.13 });
    },
  },
  freno: {
    prioridad: 2,
    tocar(s) {
      // Todo se vuelve pesado: baja y se alarga.
      s.nota({ frecuencia: n('A5'), hasta: n('D4'), duracion: 0.38, volumen: 0.11, onda: 'pulso50', cuerpo: 0.2 });
      s.nota({ frecuencia: n('D4'), en: 0.3, duracion: 0.3, volumen: 0.18, onda: 'madera' });
    },
  },
  impulso: {
    prioridad: 2,
    tocar(s) {
      s.ruido({ duracion: 0.32, volumen: 0.22, tipo: 'bandpass', corte: 700, hasta: 4200, ataque: 0.05 });
      s.nota({ frecuencia: n('D4'), hasta: n('A5'), duracion: 0.2, volumen: 0.18, onda: 'pulso25', cuerpo: 0.7 });
      s.nota({ frecuencia: n('A5'), en: 0.18, duracion: 0.16, volumen: 0.15, onda: 'pulso25' });
    },
  },
  puntal: {
    prioridad: 2,
    tocar(s) {
      // Tres vigas que se clavan, cada una más firme.
      for (let i = 0; i < 3; i += 1) {
        s.nota({ frecuencia: [294, 330, 392][i], hasta: [262, 294, 349][i], en: i * 0.07, duracion: 0.13, volumen: 0.2 + i * 0.05, onda: 'madera' });
        s.ruido({ en: i * 0.07, duracion: 0.03, volumen: 0.28, tipo: 'bandpass', corte: 1500 });
      }
    },
  },
  perforar: {
    prioridad: 2,
    tocar(s) {
      // Afilar los dientes: queda preparado, aún no rompe.
      for (let i = 0; i < 3; i += 1) {
        s.nota({ frecuencia: 420 + i * 160, en: i * 0.05, duracion: 0.05, volumen: 0.18, onda: 'pulso12' });
      }
      s.nota({ frecuencia: n('D6'), en: 0.16, duracion: 0.25, volumen: 0.1, onda: 'sine' });
    },
  },
  salto: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: n('D4'), hasta: n('F5'), duracion: 0.13, volumen: 0.15, onda: 'pulso50', cuerpo: 0.5 });
      s.nota({ frecuencia: 300, hasta: 170, en: 0.18, duracion: 0.09, volumen: 0.24, onda: 'madera' });
      s.ruido({ en: 0.18, duracion: 0.05, volumen: 0.16, tipo: 'bandpass', corte: 1100 });
    },
  },
  muda: {
    prioridad: 2,
    tocar(s) {
      // Piel que se desprende: roce a tirones y un soplo de alivio.
      for (let i = 0; i < 4; i += 1) {
        s.ruido({ en: i * 0.05, duracion: 0.045, volumen: 0.22, tipo: 'bandpass', corte: 1500 + i * 600 });
      }
      s.nota({ frecuencia: n('F5'), en: 0.2, duracion: 0.32, volumen: 0.17, onda: 'cana', cuerpo: 0.3 });
    },
  },
  recarga: {
    prioridad: 1,
    tocar(s) {
      s.nota({ frecuencia: n('A5'), duracion: 0.06, volumen: 0.11, onda: 'vidrio' });
      s.nota({ frecuencia: n('D6'), en: 0.05, duracion: 0.16, volumen: 0.12, onda: 'vidrio' });
    },
  },
  muroRoto: {
    prioridad: 3,
    tocar(s) {
      s.nota({ frecuencia: 220, hasta: 70, duracion: 0.14, volumen: 0.3, onda: 'bajo' });
      s.ruido({ duracion: 0.16, volumen: 0.42, tipo: 'bandpass', corte: 1800, hasta: 600 });
      for (let i = 0; i < 4; i += 1) {
        s.ruido({ en: 0.06 + i * 0.045 + s.azar() * 0.02, duracion: 0.025, volumen: 0.2, tipo: 'bandpass', corte: 1500 + 1800 * s.azar() });
      }
    },
  },

  // ----------------------------------------------------- golpes y finales
  choque: {
    prioridad: 3,
    tocar(s) {
      // Golpe seco: aún se puede girar. Breve, para que no tape el rescate.
      s.nota({ frecuencia: 330, hasta: 150, duracion: 0.07, volumen: 0.26, onda: 'pulso50' });
      s.ruido({ duracion: 0.035, volumen: 0.36, tipo: 'bandpass', corte: 1300 });
    },
  },
  intocable: {
    prioridad: 2,
    tocar(s) {
      for (let i = 0; i < 3; i += 1) {
        s.nota({ frecuencia: n('A5') * 0.89 ** i, en: i * 0.11, duracion: 0.07, volumen: 0.1, onda: 'vidrio' });
      }
    },
  },
  escudo: {
    prioridad: 4,
    atenua: 0.25,
    tocar(s) {
      s.ruido({ duracion: 0.09, volumen: 0.3, tipo: 'bandpass', corte: 2400, hasta: 700 });
      s.nota({ frecuencia: n('A4'), hasta: n('D4'), duracion: 0.28, volumen: 0.25, onda: 'pulso50' });
      s.nota({ frecuencia: n('A5') * 1.41, duracion: 0.3, volumen: 0.09, onda: 'sine' });
    },
  },
  rescate: {
    prioridad: 3,
    atenua: 0.5,
    tocar(s) {
      // Corto: ocurre en plena huida y no puede tapar lo que venga.
      arpegio(s, 'C5 F5', 0.08, { duracion: 0.16, volumen: 0.18 });
      s.nota({ frecuencia: n('G5'), en: 0.16, duracion: 0.4, volumen: 0.18, cuerpo: 0.3, vibrato: true });
      s.nota({ frecuencia: n('C4'), en: 0.16, duracion: 0.36, volumen: 0.12, cuerpo: 0.3 });
    },
  },
  muerte: {
    prioridad: 4,
    calla: true,
    atenua: 1.3,
    tocar(s) {
      s.ruido({ duracion: 0.4, volumen: 0.34, tipo: 'lowpass', corte: 2200, hasta: 160 });
      arpegio(s, 'A4 G#4 F4 D4', 0.13, { duracion: 0.22, volumen: 0.2, onda: 'pulso50' });
      s.nota({ frecuencia: n('D4'), hasta: n('D2'), en: 0.5, duracion: 0.75, volumen: 0.24, onda: 'bajo', cuerpo: 0.3 });
      s.nota({ frecuencia: n('D4'), en: 0.52, duracion: 0.6, volumen: 0.12, onda: 'cana', cuerpo: 0.2 });
    },
  },
  victoria: {
    prioridad: 4,
    calla: true,
    atenua: 1.9,
    tocar(s) {
      // El motivo de la serpiente, ahora en fa mayor.
      arpegio(s, 'F4 G4 A4 C5', 0.12, { duracion: 0.2, volumen: 0.16, onda: 'pulso25' });
      arpegio(s, 'F5 E5', 0.18, { duracion: 0.22, volumen: 0.16, onda: 'pulso25' }, 0.5);
      s.nota({ frecuencia: n('F5'), en: 0.88, duracion: 0.95, volumen: 0.17, onda: 'pulso25', cuerpo: 0.5, vibrato: true });
      s.nota({ frecuencia: n('A4'), en: 0.88, duracion: 0.95, volumen: 0.13, cuerpo: 0.5 });
      s.nota({ frecuencia: n('C3'), en: 0.5, duracion: 0.34, volumen: 0.18, onda: 'bajo' });
      s.nota({ frecuencia: n('F3'), en: 0.88, duracion: 0.95, volumen: 0.2, onda: 'bajo', cuerpo: 0.4 });
    },
  },

  // ------------------------------------------------- Hondón, el topo
  hondonTierra: {
    prioridad: 3,
    tocar(s, paso, dura = 1.1) {
      // El suelo se abomba: cruje cada vez más. Aún no hace daño.
      s.ruido({ duracion: dura, volumen: 0.2, tipo: 'bandpass', corte: 240, hasta: 700, ataque: dura * 0.3, cuerpo: 0.9 });
      for (let i = 0; i < 4; i += 1) {
        s.ruido({ en: dura * (0.3 + i * 0.17), duracion: 0.03, volumen: 0.14 + i * 0.03, tipo: 'bandpass', corte: 1000 + 700 * s.azar() });
      }
    },
  },
  hondonAsoma: {
    prioridad: 4,
    atenua: 1.2,
    tocar(s) {
      // Rompe el suelo y suena su motivo: fa-mib-re-LA. Solo la primera vez.
      s.ruido({ duracion: 0.25, volumen: 0.36, tipo: 'bandpass', corte: 1300, hasta: 420 });
      s.nota({ frecuencia: 200, hasta: 60, duracion: 0.25, volumen: 0.28, onda: 'trompa' });
      arpegio(s, 'F3 Eb3 D3', 0.16, { duracion: 0.24, volumen: 0.24, onda: 'trompa' }, 0.22);
      s.nota({ frecuencia: n('A2'), en: 0.7, duracion: 0.8, volumen: 0.26, onda: 'trompa', cuerpo: 0.4 });
    },
  },
  hondonEscucha: {
    prioridad: 2,
    tocar(s) {
      // Sale la cabeza y olfatea: dos veces corto y una largo.
      s.ruido({ duracion: 0.12, volumen: 0.24, tipo: 'bandpass', corte: 1000, hasta: 420 });
      [0.18, 0.31, 0.48].forEach((en, i) => {
        s.ruido({ en, duracion: i === 2 ? 0.26 : 0.09, volumen: 0.26, tipo: 'bandpass', corte: 620, hasta: 1050, ataque: 0.03 });
      });
    },
  },
  hondonAviso: {
    prioridad: 4,
    atenua: 0.6,
    tocar(s, paso, dura = 0.8) {
      // Dos rascadas y una nota que sube hasta el instante de la embestida.
      for (let i = 0; i < 2; i += 1) {
        s.ruido({ en: i * dura * 0.2, duracion: dura * 0.15, volumen: 0.36, tipo: 'bandpass', corte: 2200, hasta: 900 });
      }
      const sube = { frecuencia: n('D4'), hasta: n('G#5'), en: dura * 0.38, duracion: dura * 0.62, cuerpo: 0.95, ataque: 0.06 };
      s.nota({ ...sube, volumen: 0.085, onda: 'pulso50' });
      s.nota({ ...sube, frecuencia: n('D3'), hasta: n('G#4'), volumen: 0.08, onda: 'trompa' });
    },
  },
  hondonEmbiste: {
    prioridad: 3,
    tocar(s, paso, dura = 0.9) {
      // Retumbo que crece. Con paso 1 va bajo tierra: lo mismo, amortiguado.
      const hondo = paso >= 1;
      s.ruido({ duracion: dura, volumen: hondo ? 0.26 : 0.34, tipo: 'bandpass', corte: hondo ? 240 : 380, hasta: hondo ? 480 : 1100, ataque: dura * 0.3, cuerpo: 0.9 });
      s.nota({ frecuencia: n('D2'), hasta: n('A2'), duracion: dura, volumen: 0.15, onda: hondo ? 'bajo' : 'trompa', ataque: dura * 0.3, cuerpo: 0.9 });
    },
  },
  hondonChoca: {
    prioridad: 4,
    atenua: 0.5,
    tocar(s) {
      chocar(s, 1, 1);
    },
  },
  hondonMareo: {
    prioridad: 3,
    tocar(s, paso, dura = 5.4) {
      marear(s, ['A5', 'F5', 'D5'], dura, 0.15);
    },
  },
  hondonCerco: {
    prioridad: 3,
    tocar(s, paso, dura = 1.6) {
      // Cuero que se tensa mientras aprietas y crujidos cada vez más juntos.
      s.nota({ frecuencia: 150, hasta: 330, duracion: dura, volumen: 0.13, onda: 'pulso12', ataque: 0.08, cuerpo: 0.9 });
      s.ruido({ duracion: dura, volumen: 0.13, tipo: 'bandpass', corte: 700, hasta: 1900, ataque: 0.15, cuerpo: 0.9 });
      [0.3, 0.55, 0.73, 0.85, 0.94].forEach((parte, i) => {
        s.ruido({ en: parte * dura, duracion: 0.022, volumen: 0.22 + i * 0.03, tipo: 'bandpass', corte: 1800 + i * 250 });
      });
    },
  },
  hondonLosa: {
    prioridad: 4,
    atenua: 0.7,
    tocar(s) {
      // Salta una losa: piedra rota y la quinta clara de la serpiente.
      s.ruido({ duracion: 0.2, volumen: 0.46, tipo: 'bandpass', corte: 2000, hasta: 550 });
      s.nota({ frecuencia: 240, hasta: 70, duracion: 0.2, volumen: 0.3, onda: 'trompa' });
      for (let i = 0; i < 3; i += 1) {
        s.ruido({ en: 0.14 + i * 0.07, duracion: 0.03, volumen: 0.22, tipo: 'bandpass', corte: 1300 + 1500 * s.azar() });
      }
      arpegio(s, 'D5 A5 D6', 0.08, { duracion: 0.26, volumen: 0.16, onda: 'pulso25' }, 0.12);
    },
  },
  hondonLibre: {
    prioridad: 4,
    calla: true,
    atenua: 3,
    tocar(s) {
      // Se libra del peso: su motivo, en mayor y al fin ligero (fa#-mi-re-LA),
      // y la serpiente se lo devuelve hacia arriba.
      s.ruido({ duracion: 0.35, volumen: 0.34, tipo: 'bandpass', corte: 1500, hasta: 300 });
      arpegio(s, 'F#4 E4 D4', 0.18, { duracion: 0.28, volumen: 0.17, onda: 'trompa' }, 0.4);
      s.nota({ frecuencia: n('A4'), en: 0.94, duracion: 0.5, volumen: 0.17, onda: 'trompa', cuerpo: 0.4 });
      arpegio(s, 'D5 E5 F#5', 0.12, { duracion: 0.2, volumen: 0.14, onda: 'pulso25' }, 1.3);
      s.nota({ frecuencia: n('A5'), en: 1.66, duracion: 1.1, volumen: 0.13, onda: 'pulso25', cuerpo: 0.4, vibrato: true });
      s.nota({ frecuencia: n('F#4'), en: 1.66, duracion: 1.1, volumen: 0.1, onda: 'cana', cuerpo: 0.4 });
      s.nota({ frecuencia: n('D3'), en: 1.66, duracion: 1.1, volumen: 0.18, onda: 'bajo', cuerpo: 0.4 });
    },
  },

  hondonSacude: {
    prioridad: 3,
    tocar(s) {
      // Se le pasa el mareo: sacude las losas. La ocasión se ha ido.
      for (let i = 0; i < 4; i += 1) {
        s.ruido({ en: i * 0.07, duracion: 0.05, volumen: 0.38 - i * 0.05, tipo: 'bandpass', corte: i % 2 ? 900 : 1500 });
      }
      s.nota({ frecuencia: n('D4'), hasta: n('A3'), en: 0.05, duracion: 0.26, volumen: 0.13, onda: 'trompa' });
    },
  },
  hondonHunde: {
    prioridad: 2,
    tocar(s) {
      s.ruido({ duracion: 0.4, volumen: 0.24, tipo: 'bandpass', corte: 1200, hasta: 280, ataque: 0.04 });
      s.nota({ frecuencia: 190, hasta: 80, duracion: 0.34, volumen: 0.14, onda: 'trompa' });
    },
  },
  hondonResopla: {
    prioridad: 4,
    atenua: 0.5,
    tocar(s) {
      // Te ha dado: golpe, algo que se pierde (baja) y, detrás, su resoplido.
      s.ruido({ duracion: 0.1, volumen: 0.4, tipo: 'bandpass', corte: 1600, hasta: 600 });
      s.nota({ frecuencia: n('A4'), hasta: n('D4'), duracion: 0.2, volumen: 0.2, onda: 'pulso50' });
      s.nota({ frecuencia: n('F4'), hasta: n('A3'), en: 0.12, duracion: 0.24, volumen: 0.16, onda: 'pulso50' });
      s.ruido({ en: 0.34, duracion: 0.3, volumen: 0.24, tipo: 'bandpass', corte: 1100, hasta: 480, ataque: 0.03 });
    },
  },

  // -------------------------------------------- topillos, las crías
  // El choque y el mareo son los de Hondón en pequeño: esa señal es la lección.
  topilloAsoma: {
    prioridad: 1,
    tocar(s) {
      // Un puñadito de tierra y el motivo de su padre, en chillido.
      s.ruido({ duracion: 0.06, volumen: 0.18, tipo: 'bandpass', corte: 1500, hasta: 800 });
      arpegio(s, 'F6 Eb6 D6', 0.065, { duracion: 0.07, volumen: 0.1, onda: 'cana' }, 0.08);
    },
  },
  topilloCorre: {
    prioridad: 1,
    tocar(s) {
      for (let i = 0; i < 6; i += 1) {
        s.ruido({ en: i * 0.065, duracion: 0.022, volumen: 0.3, tipo: 'bandpass', corte: i % 2 ? 1500 : 2100 });
      }
    },
  },
  topilloChoca: {
    prioridad: 2,
    tocar(s) {
      chocar(s, 2.4, 0.55);
    },
  },
  topilloMareo: {
    prioridad: 2,
    tocar(s, paso, dura = 7) {
      marear(s, ['A6', 'F6', 'D6'], dura, 0.085);
    },
  },
  topilloRodeado: {
    prioridad: 3,
    tocar(s) {
      // Un apretón, un chillido contento y sale la manzana.
      s.nota({ frecuencia: 330, hasta: 620, duracion: 0.13, volumen: 0.11, onda: 'pulso12', cuerpo: 0.7 });
      s.ruido({ en: 0.12, duracion: 0.04, volumen: 0.24, tipo: 'bandpass', corte: 1700 });
      arpegio(s, 'D6 F6 A6', 0.07, { duracion: 0.13, volumen: 0.1, onda: 'cana' }, 0.14);
    },
  },
  topilloHuye: {
    prioridad: 1,
    tocar(s, paso) {
      // 0 se va tranquilo, 1 asustado.
      s.ruido({ duracion: 0.14, volumen: 0.17, tipo: 'bandpass', corte: 1700, hasta: 700 });
      if (paso) s.nota({ frecuencia: n('A6'), hasta: n('D6'), duracion: 0.1, volumen: 0.08, onda: 'cana' });
    },
  },

  // -------------------------------------------------- campamento y menús
  toque: {
    prioridad: 0,
    tocar(s) {
      s.nota({ frecuencia: n('D5'), hasta: n('A4'), duracion: 0.045, volumen: 0.16, onda: 'madera' });
    },
  },
  abrir: {
    prioridad: 1,
    tocar(s) {
      s.ruido({ duracion: 0.12, volumen: 0.14, tipo: 'bandpass', corte: 700, hasta: 2200, ataque: 0.04 });
      s.nota({ frecuencia: n('D5'), en: 0.04, duracion: 0.12, volumen: 0.13, onda: 'madera' });
    },
  },
  cerrar: {
    prioridad: 1,
    tocar(s) {
      s.ruido({ duracion: 0.1, volumen: 0.13, tipo: 'bandpass', corte: 2000, hasta: 700, ataque: 0.02 });
      s.nota({ frecuencia: n('A4'), en: 0.03, duracion: 0.1, volumen: 0.13, onda: 'madera' });
    },
  },
  negado: {
    prioridad: 1,
    tocar(s) {
      // Dos golpes sordos e iguales: no hay, no se puede. Sin castigo.
      for (let i = 0; i < 2; i += 1) {
        s.nota({ frecuencia: n('F4'), hasta: n('D4'), en: i * 0.09, duracion: 0.075, volumen: 0.2, onda: 'pulso50' });
      }
    },
  },
  compra: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: n('D3'), hasta: n('A2'), duracion: 0.1, volumen: 0.24 });
      arpegio(s, 'F5 A5 D6', 0.065, { duracion: 0.2, volumen: 0.2, onda: 'pulso25' }, 0.03);
    },
  },
  cofre: {
    prioridad: 3,
    atenua: 0.8,
    tocar(s) {
      // Tapa que cruje y luego la luz del oro.
      s.nota({ frecuencia: 92, hasta: 150, duracion: 0.2, volumen: 0.22, onda: 'pulso12', ataque: 0.03 });
      s.ruido({ duracion: 0.07, volumen: 0.3, tipo: 'bandpass', corte: 700, en: 0.2 });
      arpegio(s, 'A4 D5 F5 A5 D6', 0.07, { duracion: 0.4, volumen: 0.2 }, 0.24);
    },
  },
  logro: {
    prioridad: 3,
    atenua: 1,
    tocar(s) {
      // El motivo de la serpiente en campanas: hito o reliquia nueva.
      // El golpe a 80 ms es la medalla que cambia de metal.
      s.ruido({ en: 0.08, duracion: 0.03, volumen: 0.26, tipo: 'bandpass', corte: 3000 });
      s.nota({ frecuencia: 1174 * 2.67, en: 0.08, duracion: 0.2, volumen: 0.05, onda: 'sine' });
      arpegio(s, 'D5 E5 F5', 0.09, { duracion: 0.25, volumen: 0.12, onda: 'vidrio' });
      s.nota({ frecuencia: n('A5'), en: 0.27, duracion: 0.8, volumen: 0.13, onda: 'vidrio', cuerpo: 0.3 });
      s.nota({ frecuencia: n('D4'), en: 0.27, duracion: 0.7, volumen: 0.09, onda: 'cana', cuerpo: 0.4 });
    },
  },
  pausa: {
    prioridad: 2,
    tocar(s) {
      s.nota({ frecuencia: n('A5'), duracion: 0.09, volumen: 0.2, onda: 'madera' });
      s.nota({ frecuencia: n('D5'), en: 0.07, duracion: 0.2, volumen: 0.24, onda: 'madera' });
    },
  },
};
