// ============================================================================
// Encuentros: une las reglas de un jefe con el motor.
// ----------------------------------------------------------------------------
// hondon.js decide qué hace el jefe; aquí se monta su arena y se aplican las
// consecuencias. engine.js solo llama a estas funciones cuando `levelState.jefe`
// existe, así que una partida sin jefe se comporta igual que siempre.
//
// Sale una vez por partida, tras el nivel 5 y antes del refugio. No es un nivel:
// `n` sigue siendo 5. Los retos no lo tienen. Azar propio: ni los mapas ni las
// manzanas ni las cartas de una semilla cambian porque exista.
// ============================================================================

import { CONFIG } from '../config';
import { crearAzar, elegir } from '../azar';
import * as Hondon from './hondon';
import * as Topillo from './topillo';

const VERSION = 1; // súbela si cambian las reglas: las semillas darán otro encuentro

export const NOMBRES = { hondon: 'Hondón' };
export const PREMIO = 250; // monedas

// Columnas de 2×2 (esquina superior izquierda). Todas dejan 5 casillas o más hasta
// el borde: junto a cualquier muro donde choque cabe la serpiente alrededor.
export const ARENAS = {
  20: [
    [[6, 6], [12, 6], [6, 12], [12, 12]],
    [[5, 9], [13, 9]],
    [[6, 6], [12, 12]],
    [[12, 6], [6, 12]],
  ],
  16: [[[7, 7]], [[5, 5], [9, 9]], [[9, 5], [5, 9]]],
};

/** ¿Toca encuentro al superar el nivel `n`? */
export const toca = (motor, n) => n === CONFIG.rest.afterLevel && !motor.options.reto && motor.options.jefes !== false;

/** Lo que cambia en `levelState`; el resto lo pone el motor como en cualquier nivel. */
export function crearArena(motor, lado) {
  const azar = crearAzar(motor.seed, 'jefe', 'hondon', VERSION);
  const grid = Array.from({ length: lado }, () => new Uint8Array(lado));
  elegir(azar, ARENAS[lado]).forEach(([x, y]) => {
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => { grid[y + b][x + a] = 1; });
  });
  const start = { x: 4, y: lado - 3 };
  // Los segmentos que no caben en fila salen desplegándose de la cola.
  const snake = Array.from({ length: Hondon.HONDON.largoInicial }, (_, i) => ({ x: Math.max(1, start.x - i), y: start.y }));
  return {
    grid,
    start,
    snake,
    jefe: Hondon.crear({ sitio: { x: Math.floor(lado / 2), y: 3 }, azar, ajuste: motor.efectos.ajuste }),
    azarManzanas: crearAzar(motor.seed, 'manzanas', 'jefe'),
  };
}

const mundoDe = (L) => ({
  cols: L.cols,
  rows: L.rows,
  snake: L.snake,
  dir: L.dir,
  muro: (x, y) => x < 0 || y < 0 || x >= L.cols || y >= L.rows || Boolean(L.grid[y][x]),
});

export const ocupa = (L, x, y) => Boolean(L.jefe) && Hondon.ocupa(L.jefe, x, y);

/** Casillas a las que llega el jefe: lo que hay que cerrar. Se calcula una vez por paso. */
export function zona(L) {
  if (L.zonaJefe?.tick !== L.tick) L.zonaJefe = { tick: L.tick, casillas: Hondon.zonaDe(mundoDe(L), L.jefe, 60) };
  return L.zonaJefe.casillas;
}

// Un consejo la primera vez que pasa cada cosa. Sustituye al anterior: aquí un
// texto que llega tarde estorba.
const CONSEJOS = {
  asoma: () => 'Te oye moverte',
  aviso: (e) => (e.hondo ? 'Va por debajo: que choque contra el muro' : '¡Sal de la franja!'),
  rebote: () => '¡Rebota! Vuelve por el mismo carril',
  expuesto: () => '¡Está mareado! Rodéalo con el cuerpo',
  vencido: () => 'Hondón está libre. Entra en la trampilla',
};

function aconsejar(motor, e) {
  const L = motor.levelState;
  const clave = e.tipo === 'aviso' && e.hondo ? 'hondo' : e.tipo;
  if (!CONSEJOS[e.tipo] || L.consejos.has(clave)) return;
  L.consejos.add(clave);
  motor.notices = [];
  motor.noticeLeft = 0;
  motor.notify(CONSEJOS[e.tipo](e));
}

/** Un paso del jefe. Puede terminar la partida. */
export function paso(motor) {
  const L = motor.levelState;
  const j = L.jefe;
  L.jefeAntes = { x: j.x, y: j.y };
  j.medidas.ms += 1000 / motor.tps();
  for (const e of Hondon.paso(j, mundoDe(L))) {
    if (e.tipo === 'golpe') golpe(motor);
    if (e.tipo === 'seLibra') j.medidas.perdidas += 1;
    if (e.tipo === 'cerco') {
      L.invuln = CONFIG.shield.invulnTicks; // nadie muere mientras aprieta; además va a media velocidad
      L.pending = [];
    }
    if (e.tipo === 'vencido') {
      L.exit = { x: j.x, y: j.y };
      L.exitUnlocked = true;
      L.libreDesde = motor.time;
    }
    if (motor.state !== 'playing') return;
    aconsejar(motor, e);
    // Al final: los ms salen ya con la velocidad que dejan las consecuencias.
    Hondon.presentar(e, j, motor.tps()).forEach(([id, datos]) => motor.avisar(id, datos));
  }
}

// Un golpe quita la armadura, un escudo o segmentos de la cola; sin nada, se pierde.
function golpe(motor) {
  const L = motor.levelState;
  if (L.invuln > 0) return;
  const { x, y } = L.snake[0];
  L.golpes += 1;
  if (L.armor > 0) {
    L.armor = 0;
    motor.avisar('armadura', { x, y });
  } else if (motor.run.shieldUses > 0) {
    motor.run.shieldUses -= 1;
    motor.avisar('escudo', { x, y, roto: false });
  } else if (L.snake.length - Hondon.HONDON.golpe < Hondon.HONDON.minimo) {
    motor.run.lastCollision = { nx: x, ny: y, kind: 'jefe' };
    motor.finish(false, 'wall', 'jefe');
    return;
  } else {
    const piel = L.snake.splice(L.snake.length - Hondon.HONDON.golpe);
    motor.avisar('cola-perdida', { x, y, piel });
  }
  L.prevSnake = L.snake.map((p) => ({ ...p }));
  L.invuln = CONFIG.shield.invulnTicks;
}

/** La cabeza ha tocado al jefe y se acabó el margen de gracia. */
export function tocar(motor) {
  golpe(motor);
  if (motor.state !== 'playing') return;
  const j = motor.levelState.jefe;
  Hondon.tocado(j);
  motor.avisar('jefe-acierto', { x: j.x, y: j.y });
  motor.emit();
}

/** Manzanas que faltan: alimentan el cuerpo hasta el tope y no dan nada más. */
export function manzanasQueFaltan(L) {
  const { manzanas, largoTope } = Hondon.HONDON;
  return Math.min(manzanas, largoTope - L.snake.length) - L.apples.length;
}

export const crecimiento = (L, g) => Math.max(0, Math.min(g, Hondon.HONDON.largoTope - L.snake.length));

/** El Puntal no tiene derrumbe que parar: alarga el mareo. Falso si no hay ocasión. */
export function apuntalar(L) {
  if (L.jefe.estado !== 'aturdido') return false;
  L.jefe.dura += 10;
  return true;
}

/** Monedas y marcas, una sola vez. */
export function premiar(motor) {
  const L = motor.levelState;
  const { ms, golpes, perdidas } = L.jefe.medidas;
  L.premiado = true;
  motor.run.jefes = { ...motor.run.jefes, [L.jefe.id]: { vencido: true, ms: Math.round(ms), sinGolpes: golpes === 0, seguidos: perdidas === 0 } };
  motor.run.coins += PREMIO;
  motor.run.breakdown.levels += PREMIO;
}

// ---- Topillos: crías que enseñan a rodear en los niveles 4 y 5. No dañan ni estorban,
// e ignorarlos deja la partida exactamente igual que sin ellos.
export function crearTopillo(motor, n) {
  if (motor.options.topillos === false || motor.options.reto || !Topillo.TOPILLO.niveles[n]) return null;
  return Topillo.crear({ nivel: n, azar: crearAzar(motor.seed, 'topillo', 1, n) });
}

export function pasoTopillo(motor) {
  const L = motor.levelState;
  const base = mundoDe(L);
  // Un bloque que va y viene cuenta siempre como piedra: nunca asoma donde va a cerrarse.
  const vaiven = (x, y) => L.temps.some((t) => t.cells.some((c) => c.x === x && c.y === y));
  const eventos = Topillo.paso(L.topillo, {
    ...base,
    muro: (x, y) => base.muro(x, y) || vaiven(x, y),
    tapado: (x, y) => motor.isSolid(x, y),
    manzanas: L.apples,
    salida: L.exit,
    abierta: L.exitUnlocked,
    // Pasos que quedan hasta que el derrumbe tape esa casilla.
    margen: (x, y) => (motor.hazardTicksTo(x, y) * motor.tps()) / CONFIG.hazard.refTps,
  });
  eventos.forEach((e) => {
    if (e.tipo === 'rodeado') {
      const ttl = CONFIG.apples.goldTtl;
      L.apples.push({ x: e.x, y: e.y, type: 'gold', ttl, maxTtl: ttl });
    }
    Topillo.presentar(e, motor.tps()).forEach(([id, datos]) => motor.avisar(id, datos));
  });
}

/** Casillas por las que aún se escaparía, o null si queda lejos de estar rodeado. */
export function huecoTopillo(L) {
  const p = L.topillo;
  if (p?.estado !== 'dormir' && p?.estado !== 'mareado') return null;
  const zona = Hondon.zonaDesde(mundoDe(L), [p], 30);
  return zona.length <= 30 ? zona : null;
}

/** Azar de la carta de premio: las ofertas siguientes de esa semilla no cambian. */
export const azarPremio = (motor) => crearAzar(motor.seed, 'jefe', motor.levelState.jefe.id, 'premio');

/** Lo que enseña el marcador. */
export function foto(L) {
  const j = L.jefe;
  return { id: j.id, nombre: NOMBRES[j.id], vida: j.vida, vidas: Hondon.HONDON.vidas, estado: j.estado, fase: Math.min(3, Hondon.HONDON.vidas - j.vida + 1) };
}
