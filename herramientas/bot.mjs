// Jugador automático: juega partidas completas con el motor real, sin pantalla.
// Sirve para comparar ajustes de balance entre sí. NO predice cómo le irá a una
// persona: no se aburre, no se asusta y ve todo el tablero a la vez.
import { crearPartida } from '../pruebas/util/cargar.mjs';
import { crearBotJefe } from './botJefe.mjs';

const VECINOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const SEGUNDOS_POR_CARTA = 2.5; // lo que se supone que tarda alguien en elegir

/** Azar propio del bot, para que sus despistes no cambien los de la partida. */
export function azarBot(semilla) {
  let a = semilla * 2654435761;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pasos hasta cada casilla. El cuerpo se va liberando y el derrumbe avanza.
function explorar(m, x0, y0) {
  const L = m.levelState;
  const lado = L.cols;
  const cuerpo = new Map();
  L.snake.forEach((s, i) => cuerpo.set(s.y * lado + s.x, L.snake.length - i));
  const porTick = 7 / m.tps(); // ticks de derrumbe que pasan en cada paso
  const dist = new Int16Array(lado * lado).fill(-1);
  const previo = new Int16Array(lado * lado).fill(-1);
  const cola = [y0 * lado + x0];
  dist[cola[0]] = 0;
  for (let i = 0; i < cola.length; i += 1) {
    const x = cola[i] % lado;
    const y = (cola[i] - x) / lado;
    const d = dist[cola[i]] + 1;
    for (const [dx, dy] of VECINOS) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= lado || ny >= lado) continue;
      const k = ny * lado + nx;
      if (dist[k] >= 0 || L.grid[ny][nx] || (cuerpo.get(k) || 0) > d) continue;
      if (m.hazardCovers(nx, ny) || m.hazardTicksTo(nx, ny) < (d + L.snake.length) * porTick) continue;
      if (d <= 6 && m.isSolid(nx, ny)) continue;
      if (d <= 14 && L.temps.some((t) => t.state === 'warn' && t.cells.some((c) => c.x === nx && c.y === ny))) continue;
      if (d <= 3 && L.movers.some((o) => o.path.some((c, j) => Math.abs(j - o.idx) <= 1 && c.x === nx && c.y === ny))) continue;
      dist[k] = d;
      previo[k] = cola[i];
      cola.push(k);
    }
  }
  return { dist, previo, total: cola.length, lado };
}

function primerPaso(ruta, k) {
  let c = k;
  while (ruta.dist[c] > 1) c = ruta.previo[c];
  return c;
}

function decidir(m) {
  const L = m.levelState;
  const { x, y } = L.snake[0];
  const ruta = explorar(m, x, y);
  const metas = L.exitUnlocked
    ? [L.exit]
    : [...L.apples].sort((a, b) => ruta.dist[a.y * ruta.lado + a.x] - ruta.dist[b.y * ruta.lado + b.x]);
  for (const meta of metas) {
    const k = meta.y * ruta.lado + meta.x;
    if (ruta.dist[k] <= 0) continue;
    // Solo va si desde allí queda sitio para el cuerpo.
    if (!L.exitUnlocked && ruta.dist[k] < 30 && explorar(m, meta.x, meta.y).total < L.snake.length * 0.8) continue;
    const c = primerPaso(ruta, k);
    return { x: (c % ruta.lado) - x, y: Math.floor(c / ruta.lado) - y };
  }
  // Sin objetivo seguro: hacia donde quede más espacio.
  let mejor = null;
  for (const [dx, dy] of VECINOS) {
    const nx = x + dx;
    const ny = y + dy;
    if (dx === -L.dir.x && dy === -L.dir.y) continue;
    if (m.isSolid(nx, ny) || m.hazardCovers(nx, ny)) continue;
    if (L.snake.slice(0, -1).some((s) => s.x === nx && s.y === ny)) continue;
    const total = explorar(m, nx, ny).total + (dx === L.dir.x && dy === L.dir.y ? 0.5 : 0);
    if (!mejor || total > mejor.total) mejor = { x: dx, y: dy, total };
  }
  return mejor;
}

/**
 * Juega una partida.
 * @param {object} o
 * @param {number} [o.despiste]  Probabilidad de no girar a tiempo (0 a 1).
 * @param {string[]} [o.prefiere] Cartas que elige primero; si no, al azar.
 */
export function jugarPartida(Motor, { save, opciones, semilla = 1, despiste = 0.05, prefiere = [], preparar }) {
  const azar = azarBot(semilla);
  const { motor, registro } = crearPartida(Motor, {
    save,
    opciones: { semilla: `BOT${semilla}`, ...opciones },
  });
  preparar?.(motor);
  let reloj = 1000;
  const tiempos = { jugando: 0, cuenta: 0, eligiendo: 0 };
  const niveles = [];
  let nivel = null;
  const jefe = { visto: false, vencido: false, ms: 0 };
  const anteJefe = crearBotJefe(azarBot(semilla + 77777), { despiste });
  let ultimoTick = -1;

  for (let i = 0; i < 60000 && !registro.fin; i += 1) {
    const m = motor;
    const L = m.levelState;
    if (m.state === 'choosing') {
      const ids = m.offer;
      const favorita = prefiere.find((id) => ids.includes(id));
      tiempos.eligiendo += SEGUNDOS_POR_CARTA * 1000;
      m.stepHazard(SEGUNDOS_POR_CARTA * 1000);
      m.chooseCard(favorita || ids[Math.floor(azar() * ids.length)]);
      continue;
    }
    if (m.state === 'transition') { m.continueTransition(); continue; }
    if (m.state === 'rest') {
      // Compra el derrumbe lento y el escudo si puede, y sigue.
      ['derrumbe', 'escudo'].forEach((id) => m.buyRestItem(L.items.find((it) => it.id === id)));
      m.loadLevel(L.n + 1);
      continue;
    }
    const pensar = L.jefe ? anteJefe : decidir;
    if (L.jefe) { jefe.visto = true; jefe.vencido ||= L.exitUnlocked; }
    if (!nivel || nivel.n !== L.n) {
      nivel = { n: L.n, ms: 0, L: 0 };
      niveles.push(nivel);
    }
    if (!L.jefe) nivel.L = Math.max(nivel.L, L.snake.length);
    if (m.state === 'playing' && L.tick !== ultimoTick) {
      ultimoTick = L.tick;
      // Ante el jefe los despistes ya los pone su propio bot.
      if (L.grace || L.jefe || azar() >= despiste) {
        const d = pensar(m);
        L.pending = [];
        if (d) m.queueDir({ x: d.x, y: d.y });
      }
      if (m.state === 'playing') {
        const puntal = m.run.activeOrder.indexOf('puntal');
        if (puntal >= 0 && L.hazard.delay <= 0) m.activate(puntal);
      }
    } else if (L.grace) {
      const d = pensar(m);
      if (d) m.queueDir({ x: d.x, y: d.y });
    }
    const dt = m.state === 'playing' && !L.grace ? 1000 / m.tps() : 20;
    if (m.state === 'countdown') tiempos.cuenta += dt;
    else {
      tiempos.jugando += dt;
      if (L.jefe) jefe.ms += dt;
      else nivel.ms += dt;
    }
    reloj += dt;
    m.loop(reloj);
  }
  return { ...(registro.fin || { won: false, reason: 'atascado', maxLevel: motor.run.maxLevel, coins: motor.run.coins }), tiempos, niveles, jefe, choque: motor.run.lastCollision?.kind };
}
