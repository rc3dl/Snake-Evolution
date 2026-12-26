// ============================================================================
// Topillo: un encuentro diminuto que enseña a rodear antes de Hondón.
// ----------------------------------------------------------------------------
// No es sólido, no hace daño y se puede ignorar sin perder nada: quien no lo
// toca juega exactamente el mismo nivel que sin él. Si se le rodea con el
// cuerpo, suelta una manzana dorada.
//
//  Nivel 4: asoma y se queda dormido. Enseña que rodear sirve.
//  Nivel 5: echa a correr, choca y se marea. Enseña cuándo rodear.
//
// Reglas puras, en ticks de la serpiente. La regla del cerco es la de Hondón.
// ============================================================================
import { zonaDesde } from './hondon';

export const TOPILLO = {
  niveles: {
    4: { corre: false, quieto: 70 },
    5: { corre: true, quieto: 48 },
  },
  largo: 10, // no asoma hasta que el cuerpo alcance para rodearlo con holgura
  cerco: 13, // casillas que puede alcanzar, contando la suya, para estar rodeado
  veces: 2, // apariciones por nivel; ninguna más si ya se le ha rodeado
  espera: [15, 30], // ticks antes de cada aparición
  asomar: 6,
  pausa: 5, // antes de echar a correr
  carrera: [3, 7], // casillas hasta el obstáculo contra el que choca
  huir: 3,
  cerca: [4, 9], // distancia a la cabeza al asomar
  margen: 30, // ticks de más que debe tardar en llegar el derrumbe
};

const LADOS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const VISIBLE = ['dormir', 'mirar', 'correr', 'mareado'];
const entre = (azar, [a, b]) => a + Math.floor(azar() * (b - a + 1));

export function crear({ nivel, azar }) {
  return {
    ...TOPILLO.niveles[nivel],
    estado: 'lejos', // lejos | asomar | dormir | mirar | correr | mareado | huir | fuera
    t: 0,
    dura: entre(azar, TOPILLO.espera),
    x: -1,
    y: -1,
    mira: { x: 1, y: 0 },
    veces: 0,
    azar,
  };
}

function pasar(p, estado, dura) {
  p.estado = estado;
  p.t = 0;
  p.dura = dura;
}

const hay = (lista, x, y) => lista.some((c) => c.x === x && c.y === y);

/** Casillas libres por delante hasta la piedra, o −1 si pasa por la salida o una manzana. */
function recta(m, x, y, d) {
  let n = 0;
  while (!m.muro(x + d.x * (n + 1), y + d.y * (n + 1))) {
    n += 1;
    const c = { x: x + d.x * n, y: y + d.y * n };
    if (hay(m.manzanas, c.x, c.y) || (c.x === m.salida.x && c.y === m.salida.y)) return -1;
  }
  return n;
}

// Un sitio con las ocho casillas de alrededor libres: siempre cabe el cuerpo.
function despejado(m, x, y) {
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      if (m.muro(x + dx, y + dy) || hay(m.snake, x + dx, y + dy) || hay(m.manzanas, x + dx, y + dy)) return false;
      if (m.salida.x === x + dx && m.salida.y === y + dy) return false;
    }
  }
  return true;
}

function elegirSitio(p, m) {
  const h = m.snake[0];
  const [min, max] = TOPILLO.cerca;
  const tiempo = TOPILLO.asomar + p.quieto + TOPILLO.margen;
  const lista = [];
  for (let y = 1; y < m.rows - 1; y += 1) {
    for (let x = 1; x < m.cols - 1; x += 1) {
      const d = Math.abs(x - h.x) + Math.abs(y - h.y);
      if (d < min || d > max || !despejado(m, x, y) || m.margen(x, y) < tiempo) continue;
      if (!p.corre) { lista.push({ x, y, mira: LADOS[(x + y) % 4] }); continue; }
      LADOS.forEach((mira) => {
        const n = recta(m, x, y, mira);
        const fin = { x: x + mira.x * n, y: y + mira.y * n };
        if (n >= TOPILLO.carrera[0] && n <= TOPILLO.carrera[1] && m.margen(fin.x, fin.y) >= tiempo + n) lista.push({ x, y, mira });
      });
    }
  }
  return lista.length ? lista[Math.floor(p.azar() * lista.length)] : null;
}

/**
 * Avanza un tick, antes de que se mueva la serpiente.
 * @param {object} m { cols, rows, snake, muro(x,y), tapado(x,y), manzanas, salida, abierta, margen(x,y) }
 * @returns {Array<{tipo: 'asoma'|'corre'|'choca'|'mareado'|'rodeado'|'huye', x, y}>}
 */
export function paso(p, m) {
  const eventos = [];
  const avisar = (tipo, extra) => eventos.push({ tipo, x: p.x, y: p.y, ...extra });
  if (p.estado === 'fuera') return eventos;
  p.t += 1;

  if (VISIBLE.includes(p.estado)) {
    // Lo han pisado, le ha caído una manzana encima o llega el derrumbe: se va.
    if (hay(m.snake, p.x, p.y) || hay(m.manzanas, p.x, p.y) || m.tapado(p.x, p.y) || m.margen(p.x, p.y) <= 2) {
      avisar('huye', { asustado: true });
      pasar(p, 'huir', TOPILLO.huir);
      return eventos;
    }
    if (p.estado !== 'correr' && zonaDesde(m, [p], TOPILLO.cerco).length <= TOPILLO.cerco) {
      avisar('rodeado');
      p.veces = TOPILLO.veces;
      p.feliz = true; // solo para el dibujo
      pasar(p, 'huir', TOPILLO.huir);
      return eventos;
    }
  }

  switch (p.estado) {
    case 'lejos': {
      if (p.veces >= TOPILLO.veces || m.abierta) { p.estado = 'fuera'; break; }
      if (p.t < p.dura || m.snake.length < TOPILLO.largo) break;
      const sitio = elegirSitio(p, m);
      if (!sitio) { pasar(p, 'lejos', 5); break; }
      Object.assign(p, sitio);
      p.veces += 1;
      pasar(p, 'asomar', TOPILLO.asomar);
      break;
    }
    case 'asomar':
      if (p.t < p.dura) break;
      if (hay(m.snake, p.x, p.y)) { pasar(p, 'huir', 1); break; }
      avisar('asoma');
      pasar(p, p.corre ? 'mirar' : 'dormir', p.corre ? TOPILLO.pausa : p.quieto);
      break;
    case 'mirar':
      if (p.t < p.dura) break;
      avisar('corre');
      pasar(p, 'correr', 0);
      break;
    case 'correr': {
      if (p.t % 2) break; // una casilla cada dos ticks: se le ve venir
      const x = p.x + p.mira.x;
      const y = p.y + p.mira.y;
      if (m.muro(x, y) || hay(m.snake, x, y)) {
        avisar('choca', { contra: m.muro(x, y) ? 'piedra' : 'cuerpo' });
        avisar('mareado', { ticks: p.quieto });
        pasar(p, 'mareado', p.quieto);
      } else { p.x = x; p.y = y; }
      break;
    }
    case 'dormir':
    case 'mareado':
      if (p.t < p.dura) break;
      avisar('huye', { asustado: false });
      pasar(p, 'huir', TOPILLO.huir);
      break;
    case 'huir':
      if (p.t >= p.dura) pasar(p, 'lejos', entre(p.azar, TOPILLO.espera));
      break;
    default:
  }
  return eventos;
}

/** Nombres para `motor.onEvento`, con el mismo estilo que los del jefe. */
export function presentar(e, tps) {
  const { tipo, ticks, ...datos } = e;
  if (ticks) datos.ms = Math.round((ticks * 1000) / tps);
  return [[`topillo-${tipo}`, datos]];
}
