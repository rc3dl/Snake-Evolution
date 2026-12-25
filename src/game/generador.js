// ============================================================================
// Generador de niveles
// ----------------------------------------------------------------------------
// Construye un nivel nuevo a partir de una semilla, con piezas diseñadas a mano
// y reglas que se comprueban ANTES de aceptarlo. Devuelve la misma estructura
// que `buildLevel` (maps.js): el motor no distingue de dónde sale el mapa.
//
//  1. El tablero se divide en bloques de 5×5. Cada bloque puede recibir un
//     módulo de 3×3; su anillo exterior queda libre, así que siempre hay
//     pasillos de dos casillas entre módulos.
//  2. Cada nivel tiene un presupuesto de desafío. Lo que se gasta en obstáculos
//     móviles o temporales no se gasta en muros: no sube todo a la vez.
//  3. Si el mapa incumple una regla (`revisarMapa`), se prueba la siguiente
//     variante de la misma semilla. Si ninguna sirve, se usa el mapa clásico.
//
// Al cambiar algo que altere los mapas hay que subir VERSION_GENERADOR.
// ============================================================================

import { CONFIG } from './config';
import { crearAzar, elegir, entero } from './azar';
import { buildLevel } from './maps';

export const VERSION_GENERADOR = 1;
export const MAX_INTENTOS = 30;

const VECINOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BLOQUE = 5;

// Módulos: interior de 3×3 y lo que cuestan.
const MODULOS = {
  dado: { coste: 1, arte: ['##.', '##.', '...'] },
  barraH: { coste: 1, arte: ['...', '###', '...'] },
  barraV: { coste: 1, arte: ['.#.', '.#.', '.#.'] },
  ele: { coste: 2, arte: ['#..', '#..', '###'] },
  escuadra: { coste: 2, arte: ['###', '..#', '..#'] },
  te: { coste: 2, arte: ['###', '.#.', '.#.'] },
  cruz: { coste: 2, arte: ['.#.', '###', '.#.'] },
  zigzag: { coste: 2, arte: ['##.', '...', '.##'] },
  diagonal: { coste: 2, arte: ['#..', '.#.', '..#'] },
  columnas: { coste: 2, arte: ['#.#', '...', '#.#'] },
  macizo: { coste: 3, arte: ['###', '###', '###'] },
};

// Qué introduce cada nivel: una novedad cada vez, y el descanso tras el 5.
//  moviles / temporales: [mínimo, máximo]. `barrido`: probabilidad de muro barredor.
const PLAN = {
  1: { modulos: [] },
  2: { modulos: ['dado', 'barraH', 'barraV'] },
  3: { modulos: ['dado', 'barraH', 'barraV', 'ele', 'escuadra'] },
  4: { modulos: ['barraH', 'barraV', 'ele', 'escuadra', 'te', 'zigzag'] },
  5: { modulos: ['ele', 'escuadra', 'te', 'cruz', 'zigzag', 'columnas', 'macizo'] },
  6: { modulos: ['columnas', 'macizo', 'diagonal', 'barraH', 'barraV'] },
  7: { modulos: ['dado', 'ele', 'columnas', 'barraH', 'barraV'], moviles: [1, 2] },
  8: { modulos: ['dado', 'te', 'cruz', 'diagonal', 'columnas'], temporales: [2, 3] },
  9: { modulos: ['ele', 'escuadra', 'zigzag', 'columnas', 'macizo'], moviles: [1, 1], temporales: [1, 2] },
  10: { modulos: ['dado', 'columnas', 'macizo', 'cruz', 'diagonal'], moviles: [2, 2], barrido: 0.5 },
};

const COSTE_MOVIL = 4;
const COSTE_TEMPORAL = 3;
const COSTE_BARRIDO = 8;

const clave = (x, y) => y * 100 + x;

/** Distancia de una casilla al borde por el que entra el derrumbe. */
export function distanciaAlOrigen(x, y, lado, dir) {
  if (dir === 'up') return lado - 1 - y;
  if (dir === 'down') return y;
  if (dir === 'left') return lado - 1 - x;
  return x;
}

export function presupuesto(nivel, arena = false, ajuste = 0) {
  const g = CONFIG.generator;
  const base = g.budget[nivel - 1] ?? g.budget[g.budget.length - 1];
  return Math.round(base * (arena ? g.arenaBudget : 1) * (1 + g.adjustBudget * ajuste));
}

// ---------------------------------------------------------------- reglas
function recorrer(grid, lado, x0, y0) {
  const dist = new Map([[clave(x0, y0), 0]]);
  const cola = [[x0, y0]];
  for (let i = 0; i < cola.length; i += 1) {
    const [x, y] = cola[i];
    const d = dist.get(clave(x, y));
    for (const [dx, dy] of VECINOS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= lado || ny >= lado || grid[ny][nx]) continue;
      if (dist.has(clave(nx, ny))) continue;
      dist.set(clave(nx, ny), d + 1);
      cola.push([nx, ny]);
    }
  }
  return dist;
}

// ¿Hay alguna casilla que, al taparla, parta el mapa en dos? (Tarjan iterativo)
function tieneCuelloDeBotella(grid, lado, x0, y0) {
  const orden = new Map();
  const bajo = new Map();
  const pila = [{ x: x0, y: y0, padre: -1, i: 0, hijos: 0 }];
  let n = 0;
  orden.set(clave(x0, y0), n);
  bajo.set(clave(x0, y0), n);
  while (pila.length) {
    const c = pila[pila.length - 1];
    const k = clave(c.x, c.y);
    if (c.i < 4) {
      const [dx, dy] = VECINOS[c.i];
      c.i += 1;
      const nx = c.x + dx;
      const ny = c.y + dy;
      if (nx < 0 || ny < 0 || nx >= lado || ny >= lado || grid[ny][nx]) continue;
      const nk = clave(nx, ny);
      if (nk === c.padre) continue;
      if (orden.has(nk)) {
        bajo.set(k, Math.min(bajo.get(k), orden.get(nk)));
        continue;
      }
      n += 1;
      orden.set(nk, n);
      bajo.set(nk, n);
      c.hijos += 1;
      pila.push({ x: nx, y: ny, padre: k, i: 0, hijos: 0 });
    } else {
      pila.pop();
      const p = pila[pila.length - 1];
      if (!p) return c.hijos > 1; // la raíz corta si tiene dos ramas
      const pk = clave(p.x, p.y);
      bajo.set(pk, Math.min(bajo.get(pk), bajo.get(k)));
      if (pila.length > 1 && bajo.get(k) >= orden.get(pk)) return true;
    }
  }
  return false;
}

/** Copia del tablero con los obstáculos temporales como si fueran muros. */
function conTemporales(grid, temps) {
  const copia = grid.map((fila) => Uint8Array.from(fila));
  temps.forEach((t) => t.cells.forEach((c) => { copia[c.y][c.x] = 1; }));
  return copia;
}

function revisarTerreno(grid, lado, nivel) {
  const g = CONFIG.generator;
  let libres = 0;
  let estrechas = 0;
  let inicio = null;
  const muro = (x, y) => x < 0 || y < 0 || x >= lado || y >= lado || Boolean(grid[y][x]);
  for (let y = 0; y < lado; y += 1) {
    for (let x = 0; x < lado; x += 1) {
      if (grid[y][x]) continue;
      libres += 1;
      inicio ||= [x, y];
      const izq = muro(x - 1, y);
      const der = muro(x + 1, y);
      const arr = muro(x, y - 1);
      const aba = muro(x, y + 1);
      if (izq + der + arr + aba > 2) return 'V3 callejón sin salida';
      if ((izq && der) || (arr && aba)) estrechas += 1;
    }
  }
  if (libres < lado * lado * g.minFree) return 'V1 poco espacio';
  if (recorrer(grid, lado, ...inicio).size !== libres) return 'V2 zonas aisladas';
  if (tieneCuelloDeBotella(grid, lado, ...inicio)) return 'V4 cuello de botella';
  if (estrechas > libres * (nivel <= 3 ? g.maxNarrowEarly : g.maxNarrow)) return 'V5 demasiados pasos estrechos';
  return null;
}

/**
 * Comprueba todas las reglas de un nivel. Devuelve null si es válido o el texto
 * de la primera regla incumplida. Las pruebas la usan sobre miles de semillas.
 */
export function revisarMapa(m, nivel) {
  const lado = m.size;
  const terreno = revisarTerreno(m.grid, lado, nivel) || revisarTerreno(conTemporales(m.grid, m.temps), lado, nivel);
  if (terreno) return terreno;
  const g = CONFIG.generator;
  const solido = conTemporales(m.grid, m.temps);
  const libre = (x, y) => x >= 0 && y >= 0 && x < lado && y < lado && !solido[y][x];

  // V6 inicio seguro
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) if (!libre(m.start.x + dx, m.start.y + dy)) return 'V6 inicio encajonado';
  }
  for (let i = 1; i <= g.startAhead; i += 1) {
    if (!libre(m.start.x + m.dir.x * i, m.start.y + m.dir.y * i)) return 'V6 choque nada más empezar';
  }
  if (m.snake.some((s) => !libre(s.x, s.y))) return 'V6 cuerpo dentro de un muro';
  if (distanciaAlOrigen(m.start.x, m.start.y, lado, m.hazardDir) < g.startRows) return 'V6 inicio junto al derrumbe';

  // V7 salida
  if (!libre(m.exit.x, m.exit.y)) return 'V7 salida tapada';
  if (distanciaAlOrigen(m.exit.x, m.exit.y, lado, m.hazardDir) < lado - g.exitBand) return 'V7 salida poco protegida';
  const d = recorrer(solido, lado, m.start.x, m.start.y).get(clave(m.exit.x, m.exit.y));
  if (d === undefined || d < g.exitDistance) return 'V7 salida demasiado cerca';

  // V8 móviles
  const lejos = (c, p, min) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) >= min;
  for (const mov of m.movers) {
    for (const c of mov.path) {
      if (!libre(c.x, c.y)) return 'V8 móvil atraviesa un muro';
      if (!lejos(c, m.start, g.moverStart)) return 'V8 móvil junto al inicio';
      if (!lejos(c, m.exit, 2)) return 'V8 móvil sobre la salida';
    }
  }
  for (let i = 0; i < m.movers.length; i += 1) {
    for (let j = i + 1; j < m.movers.length; j += 1) {
      if (mismaLinea(m.movers[i].path, m.movers[j].path)) return 'V8 dos móviles en la misma línea';
    }
  }
  return null;
}

function mismaLinea(a, b) {
  const horizontal = (p) => p[0].y === p[p.length - 1].y;
  if (horizontal(a) !== horizontal(b)) return false;
  return horizontal(a) ? Math.abs(a[0].y - b[0].y) < 2 : Math.abs(a[0].x - b[0].x) < 2;
}

// V10: parecido entre dos mapas (casillas de muro en común).
export function parecido(a, b) {
  if (a.length !== b.length) return 0;
  let comunes = 0;
  let total = 0;
  for (let y = 0; y < a.length; y += 1) {
    for (let x = 0; x < a.length; x += 1) {
      if (a[y][x] && b[y][x]) comunes += 1;
      if (a[y][x] || b[y][x]) total += 1;
    }
  }
  return total ? comunes / total : 0;
}

// ---------------------------------------------------------------- piezas
function ponerModulo(grid, arte, bx, by, margen, giro) {
  arte.forEach((fila, y) => {
    [...fila].forEach((c, x) => {
      if (c !== '#') return;
      const ax = giro.x ? 2 - x : x;
      const ay = giro.y ? 2 - y : y;
      grid[margen.y + by * BLOQUE + 1 + ay][margen.x + bx * BLOQUE + 1 + ax] = 1;
    });
  });
}

function construirMuros(azar, lado, nombres, gasto) {
  const grid = Array.from({ length: lado }, () => new Uint8Array(lado));
  if (!nombres.length || gasto <= 0) return grid;
  const n = Math.floor(lado / BLOQUE);
  const sobra = lado - n * BLOQUE;
  const margen = { x: entero(azar, 0, sobra), y: entero(azar, 0, sobra) };
  const simetria = elegir(azar, ['ninguna', 'espejo', 'giro']);
  const usados = new Set();
  // Pocos tipos por mapa: se lee mejor y cada mapa tiene su carácter.
  const tipos = [elegir(azar, nombres), elegir(azar, nombres), elegir(azar, nombres)];

  let queda = gasto;
  for (let i = 0; i < 60 && queda > 0; i += 1) {
    const bx = entero(azar, 0, n - 1);
    const by = entero(azar, 0, n - 1);
    const modulo = MODULOS[elegir(azar, tipos)];
    const giro = { x: azar() < 0.5, y: azar() < 0.5 };
    const sitios = [{ bx, by, giro }];
    if (simetria === 'espejo') sitios.push({ bx: n - 1 - bx, by, giro: { x: !giro.x, y: giro.y } });
    if (simetria === 'giro') sitios.push({ bx: n - 1 - bx, by: n - 1 - by, giro: { x: !giro.x, y: !giro.y } });
    const unicos = sitios.filter((s, j) => sitios.findIndex((o) => o.bx === s.bx && o.by === s.by) === j);
    if (unicos.some((s) => usados.has(clave(s.bx, s.by)))) continue;
    if (modulo.coste * unicos.length > queda) continue;
    unicos.forEach((s) => {
      usados.add(clave(s.bx, s.by));
      ponerModulo(grid, modulo.arte, s.bx, s.by, margen, s.giro);
    });
    queda -= modulo.coste * unicos.length;
  }
  return grid;
}

function ponerTemporales(azar, grid, lado, cantidad) {
  const temps = [];
  for (let i = 0; i < 80 && temps.length < cantidad; i += 1) {
    const [w, h] = azar() < 0.5 ? [3, 2] : [2, 3];
    const x = entero(azar, 1, lado - 1 - w);
    const y = entero(azar, 1, lado - 1 - h);
    const cells = [];
    for (let j = 0; j < h; j += 1) for (let k = 0; k < w; k += 1) cells.push({ x: x + k, y: y + j });
    const cerca = (c) => temps.some((t) => t.cells.some((o) => Math.abs(o.x - c.x) + Math.abs(o.y - c.y) < 3));
    // Un anillo libre alrededor: nunca se pega a un muro.
    let limpio = true;
    for (let j = -1; j <= h && limpio; j += 1) {
      for (let k = -1; k <= w && limpio; k += 1) if (grid[y + j]?.[x + k]) limpio = false;
    }
    if (!limpio || cells.some(cerca)) continue;
    const desfase = temps.length * 18;
    temps.push({ cells, state: 'hidden', timer: desfase, phaseOffset: desfase });
  }
  return temps;
}

function ponerMoviles(azar, grid, lado, cantidad, inicio, salida) {
  const movers = [];
  const lejos = (c, p, min) => Math.abs(c.x - p.x) + Math.abs(c.y - p.y) >= min;
  for (let i = 0; i < 120 && movers.length < cantidad; i += 1) {
    const horizontal = azar() < 0.5;
    const fijo = entero(azar, 1, lado - 2);
    const largo = entero(azar, Math.floor(lado * 0.45), Math.floor(lado * 0.8));
    const desde = entero(azar, 0, lado - largo);
    const path = Array.from({ length: largo }, (_, k) =>
      horizontal ? { x: desde + k, y: fijo } : { x: fijo, y: desde + k });
    const vale = path.every((c) =>
      !grid[c.y][c.x] && lejos(c, inicio, CONFIG.generator.moverStart) && lejos(c, salida, 2));
    if (!vale || movers.some((m) => mismaLinea(m.path, path))) continue;
    if (azar() < 0.5) path.reverse();
    movers.push({ path, interval: CONFIG.obstacles.moverInterval, idx: 0, dir: 1, timer: 0 });
  }
  return movers;
}

function ponerInicio(azar, solido, lado, hazardDir) {
  const g = CONFIG.generator;
  const libre = (x, y) => x >= 0 && y >= 0 && x < lado && y < lado && !solido[y][x];
  const opciones = [];
  const centro = (lado - 1) / 2;
  for (let y = 2; y < lado - 2; y += 1) {
    for (let x = 2; x < lado - 2; x += 1) {
      if (Math.abs(x - centro) + Math.abs(y - centro) > lado * 0.35) continue;
      if (distanciaAlOrigen(x, y, lado, hazardDir) < g.startRows) continue;
      let hueco = true;
      for (let dy = -1; dy <= 1 && hueco; dy += 1) {
        for (let dx = -1; dx <= 1 && hueco; dx += 1) hueco = libre(x + dx, y + dy);
      }
      if (!hueco) continue;
      for (const [dx, dy] of VECINOS) {
        let vale = true;
        for (let i = 1; i <= g.startAhead && vale; i += 1) vale = libre(x + dx * i, y + dy * i);
        for (let i = 1; i < CONFIG.snake.startLength && vale; i += 1) vale = libre(x - dx * i, y - dy * i);
        if (vale) opciones.push({ x, y, dir: { x: dx, y: dy } });
      }
    }
  }
  return opciones.length ? elegir(azar, opciones) : null;
}

function ponerSalida(azar, solido, lado, hazardDir, inicio) {
  const g = CONFIG.generator;
  const opciones = [];
  recorrer(solido, lado, inicio.x, inicio.y).forEach((d, k) => {
    const x = k % 100;
    const y = Math.floor(k / 100);
    if (d >= g.exitDistance && distanciaAlOrigen(x, y, lado, hazardDir) >= lado - g.exitBand) opciones.push({ x, y });
  });
  return opciones.length ? elegir(azar, opciones) : null;
}

// ---------------------------------------------------------------- nivel
function intentar(azar, nivel, arena, ajuste) {
  const lado = arena ? CONFIG.board.arenaCols : CONFIG.board.cols;
  const plan = PLAN[nivel] || PLAN[10];
  let queda = presupuesto(nivel, arena, ajuste);

  const barre = plan.barrido && azar() < plan.barrido;
  let moviles = plan.moviles && !barre ? entero(azar, ...plan.moviles) : 0;
  const temporales = plan.temporales ? entero(azar, ...plan.temporales) : 0;
  if (ajuste <= -2 && moviles > 1) moviles -= 1;
  queda -= (barre ? COSTE_BARRIDO : 0) + moviles * COSTE_MOVIL + temporales * COSTE_TEMPORAL;

  const hazardDir = elegir(azar, ['up', 'down', 'left', 'right']);
  const grid = construirMuros(azar, lado, plan.modulos, queda);
  const temps = ponerTemporales(azar, grid, lado, temporales);
  const solido = conTemporales(grid, temps);
  const inicio = ponerInicio(azar, solido, lado, hazardDir);
  if (!inicio) return null;
  const exit = ponerSalida(azar, solido, lado, hazardDir, inicio);
  if (!exit) return null;
  const movers = ponerMoviles(azar, solido, lado, moviles, inicio, exit);
  if (temps.length < temporales || movers.length < moviles) return null;

  let sweep = null;
  if (barre) {
    const gapLen = arena ? 4 : 5;
    const tope = lado - gapLen;
    const gaps = [entero(azar, 0, Math.floor(tope / 3)), entero(azar, Math.floor(tope / 2), tope), entero(azar, 0, tope)];
    sweep = { x: -1, timer: 0, rest: 0, gapLen, gaps, gi: 0, gapY: gaps[0] };
  }

  const start = { x: inicio.x, y: inicio.y };
  const { dir } = inicio;
  const snake = Array.from({ length: CONFIG.snake.startLength }, (_, i) => ({
    x: start.x - dir.x * i,
    y: start.y - dir.y * i,
  }));
  let freeCells = 0;
  grid.forEach((fila) => fila.forEach((c) => { freeCells += c ? 0 : 1; }));
  return { size: lado, cols: lado, rows: lado, grid, start, exit, dir, snake, movers, temps, sweep, freeCells, hazardDir };
}

/**
 * Nivel generado y validado.
 * @param {object} o
 * @param {string} o.semilla
 * @param {number} o.nivel     1 a 10.
 * @param {boolean} [o.arena]  Tablero de 16×16.
 * @param {number} [o.ajuste]  Paso de adaptación, de −3 a +3.
 * @param {Array} [o.previos]  Tableros de los últimos niveles, para no repetirse.
 */
export function generarNivel({ semilla, nivel, arena = false, ajuste = 0, previos = [] }) {
  for (let variante = 0; variante < MAX_INTENTOS; variante += 1) {
    const azar = crearAzar(semilla, 'mapa', VERSION_GENERADOR, nivel, arena ? 'arena' : 'campo', ajuste, variante);
    const m = intentar(azar, nivel, arena, ajuste);
    if (!m || revisarMapa(m, nivel)) continue;
    if (previos.some((g) => parecido(g, m.grid) > CONFIG.generator.maxLikeness)) continue;
    return { ...m, generado: true, variante };
  }
  return { ...buildLevel(nivel, arena), generado: false, variante: MAX_INTENTOS };
}
