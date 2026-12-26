// El encuentro con Hondón, con el motor real: que siempre avise, siempre se pueda
// esquivar, nunca bloquee la partida y no cambie nada de una semilla.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, crearPartida, prepararNavegador } from './util/cargar.mjs';
import { azarBot } from '../herramientas/bot.mjs';
import { crearBotJefe } from '../herramientas/botJefe.mjs';

prepararNavegador();
const { Motor, H, guardadoPorDefecto, sanear, migrar, acciones, CONFIG } = await cargar(`
  export { default as Motor } from './src/game/engine.js';
  export * as H from './src/game/encuentros/hondon.js';
  export * as acciones from './src/game/acciones.js';
  export { CONFIG } from './src/game/config.js';
  export { guardadoPorDefecto, sanear, migrar } from './src/game/save.js';
`);

const LADOS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const clave = (c) => c.y * 100 + c.x;
const muroDe = (L) => (x, y) => x < 0 || y < 0 || x >= L.cols || y >= L.rows || Boolean(L.grid[y][x]);
const junto = (j, x, y) => Math.abs(x - j.x) <= 1 && Math.abs(y - j.y) <= 1;

function encuentro(semilla, opciones = {}, eventos = {}) {
  const p = crearPartida(Motor, { save: guardadoPorDefecto(), opciones: { semilla: `JEFE${semilla}`, ...opciones }, ...eventos });
  p.motor.loadEncuentro();
  p.jugar();
  return p;
}

/** El bot juega el encuentro. `ver(id, datos, motor)` recibe cada aviso; `tick(motor)`, cada paso. */
function jugarlo(semilla, { opciones, bot = {}, ver, tick, tope = 2500 } = {}) {
  let motor = null;
  const { motor: m, registro } = encuentro(semilla, opciones, ver ? { onEvento: (id, d) => motor && ver(id, d, motor) } : {});
  motor = m;
  const pensar = crearBotJefe(azarBot(semilla), { despiste: 0.12, reaccion: 4, ...bot });
  let reloj = 5000;
  let ultimo = -1;
  m.loop(reloj);
  for (let i = 0; i < tope && !registro.fin && !m.levelState.premiado; i += 1) {
    const L = m.levelState;
    if (m.state === 'playing' && (L.tick !== ultimo || L.grace)) {
      ultimo = L.tick;
      const d = pensar(m);
      if (d) { L.pending = []; m.queueDir({ x: d.x, y: d.y }); }
    }
    reloj += m.state === 'playing' && !L.grace ? 1000 / m.tps() : 20;
    m.loop(reloj);
    tick?.(m);
  }
  return { motor: m, registro };
}

/** Busca por fuerza, moviendo la serpiente entera, una ruta viva hasta que acabe el ataque. */
function sobrevive(m) {
  const L = m.levelState;
  const j = L.jefe;
  const carril = new Set(j.carril.map(clave));
  const muro = muroDe(L);
  const aviso = j.dura;
  const fin = aviso + Math.ceil(j.camino.length / 2) + 1;
  let nodos = 0;
  const libre = (snake, x, y) => !muro(x, y) && !junto(j, x, y) && !snake.slice(0, -1).some((s) => s.x === x && s.y === y);
  const ir = (snake, dir, t) => {
    if (t > fin) return true;
    nodos += 1;
    if (nodos > 200000) return false;
    // Los tres primeros pasos se gastan en reaccionar: sigue recto si puede.
    const recto = t <= 3 && libre(snake, snake[0].x + dir.x, snake[0].y + dir.y);
    const opciones = recto ? [dir] : LADOS.filter((d) => d.x !== -dir.x || d.y !== -dir.y)
      .sort((a, b) => carril.has(clave({ x: snake[0].x + a.x, y: snake[0].y + a.y })) - carril.has(clave({ x: snake[0].x + b.x, y: snake[0].y + b.y })));
    return opciones.some((d) => {
      const x = snake[0].x + d.x;
      const y = snake[0].y + d.y;
      if (!libre(snake, x, y) || (t >= aviso && carril.has(clave({ x, y })))) return false;
      return ir([{ x, y }, ...snake.slice(0, -1)], d, t + 1);
    });
  };
  return ir(L.snake.map((s) => ({ ...s })), L.dir, 1);
}

test('cada embestida se avisa y deja una salida real', () => {
  let avisos = 0;
  for (const opciones of [{}, { challenge: true }]) {
    for (let s = 1; s <= 16; s += 1) {
      jugarlo(s, { opciones, bot: { rodea: s % 2 === 0 }, ver: (id, d, m) => {
        if (id !== 'jefe-aviso') return;
        avisos += 1;
        assert.ok(sobrevive(m), `semilla ${s}, paso ${m.levelState.tick}`);
      } });
    }
  }
  assert.ok(avisos > 150, `solo ${avisos} avisos`);
});

test('nada hace daño antes de acabar el aviso ni fuera de lo marcado', () => {
  let golpes = 0;
  for (let s = 1; s <= 40; s += 1) {
    let aviso = null;
    jugarlo(s, { bot: { rodea: s % 2 === 0, despiste: 0.3 }, ver: (id, d, m) => {
      const L = m.levelState;
      if (id === 'jefe-aviso') aviso = { tick: L.tick, dura: L.jefe.dura, zona: new Set(d.casillas.map(clave)) };
      if (id === 'jefe-ataque') assert.ok(L.tick - aviso.tick >= Math.max(9, aviso.dura));
      if (id === 'jefe-acierto' && !L.grace && m.run.lastCollision?.kind !== 'jefe') {
        golpes += 1;
        assert.ok(L.tick - aviso.tick >= aviso.dura);
        assert.ok(aviso.zona.has(clave(L.snake[0])), 'golpe fuera de la franja');
      }
    } });
  }
  assert.ok(golpes > 5, `solo ${golpes} golpes`);
});

test('nunca asoma encima del cuerpo ni dentro de la piedra', () => {
  for (let s = 1; s <= 20; s += 1) {
    jugarlo(s, { ver: (id, d, m) => {
      if (id !== 'jefe-escucha') return;
      const L = m.levelState;
      H.casillas(d.x, d.y).forEach((c) => {
        assert.ok(!muroDe(L)(c.x, c.y));
        assert.ok(!m.snakeAt(c.x, c.y));
      });
    } });
  }
});

test('siempre hay comida por debajo del tope: nadie queda demasiado corto', () => {
  for (let s = 1; s <= 12; s += 1) {
    jugarlo(s, { tick: (m) => {
      const L = m.levelState;
      if (m.state !== 'playing' || L.exitUnlocked) return;
      assert.ok(L.snake.length <= H.HONDON.largoTope);
      // Encerrada en su propio cuerpo no hay dónde ponerla: sale en cuanto se abre paso.
      if (L.snake.length < H.HONDON.largoTope - 1) assert.ok(L.apples.length >= 1 || !m.pickFreeCell());
    } });
  }
});

test('se le puede cercar con el largo del que se dispone, en el centro y contra un muro', () => {
  const muro = (x, y) => x < 0 || y < 0 || x > 19 || y > 19;
  const vuelta = [];
  for (let i = -2; i < 2; i += 1) vuelta.push([i, -2]);
  for (let i = -2; i < 2; i += 1) vuelta.push([2, i]);
  for (let i = 2; i > -2; i -= 1) vuelta.push([i, 2]);
  for (let i = 2; i > -2; i -= 1) vuelta.push([-2, i]);
  const minimo = (j) => {
    let mejor = Infinity;
    for (let k = 0; k < vuelta.length; k += 1) {
      const c = [...vuelta.slice(k), ...vuelta.slice(0, k)].map(([a, b]) => ({ x: j.x + a, y: j.y + b }));
      const corte = c.findIndex((p) => muro(p.x, p.y));
      const cuerpo = corte >= 0 ? c.slice(0, corte) : c;
      for (let n = 1; n <= cuerpo.length; n += 1) {
        if (H.zonaDe({ muro, snake: cuerpo.slice(0, n) }, j, 29).length <= 29) { mejor = Math.min(mejor, n); break; }
      }
    }
    return mejor;
  };
  assert.ok(minimo({ x: 10, y: 10 }) <= 16);
  assert.ok(minimo({ x: 18, y: 10 }) <= H.HONDON.largoInicial);
  assert.ok(minimo({ x: 18, y: 18 }) <= 7);
});

test('la misma semilla y las mismas entradas repiten el encuentro', () => {
  const traza = (s) => {
    const r = [];
    jugarlo(s, { ver: (id, d) => r.push([id, d.x, d.y]) });
    return r;
  };
  assert.deepEqual(traza(7), traza(7));
  assert.notDeepEqual(traza(7), traza(8));
});

test('la pausa y el margen de gracia congelan a Hondón', () => {
  const { motor: m, avanzar } = encuentro(3);
  avanzar(2000);
  const foto = () => JSON.stringify([m.levelState.jefe.estado, m.levelState.jefe.t, m.levelState.tick]);
  m.pause();
  const antes = foto();
  avanzar(5000);
  assert.equal(foto(), antes);
  m.resume();
  m.countdownMs = 0;
  m.state = 'playing';
  m.levelState.grace = { nx: 0, ny: 0, kind: 'muro', left: 1000 };
  avanzar(500);
  assert.equal(foto(), antes);
});

test('un golpe quita primero el escudo, después cola, y solo sin cola se pierde', () => {
  const { motor: m, registro } = encuentro(4);
  const L = m.levelState;
  L.jefe.estado = 'escuchar';
  const choque = { nx: L.jefe.x, ny: L.jefe.y, kind: 'jefe' };
  m.run.shieldUses = 1;
  m.resolveCollision(choque);
  assert.equal(m.run.shieldUses, 0);
  assert.equal(L.snake.length, H.HONDON.largoInicial);
  m.resolveCollision(choque); // recién golpeada es intocable
  assert.equal(L.snake.length, H.HONDON.largoInicial);
  L.invuln = 0;
  m.resolveCollision(choque);
  assert.equal(L.snake.length, H.HONDON.largoInicial - H.HONDON.golpe);
  assert.equal(registro.eventos.filter((e) => e.id === 'cola-perdida')[0].piel.length, 5);
  L.invuln = 0;
  L.snake.length = 7;
  m.resolveCollision(choque);
  assert.equal(m.state, 'dying');
  assert.equal(m.endPayload.choque, 'jefe');
});

test('la primera ocasión dura más y, si se pierde, enseña por dónde se escapó', () => {
  const { motor: m } = encuentro(6);
  const L = m.levelState;
  const mareos = [];
  jugarlo(6, { bot: { rodea: false }, ver: (id, d, motor) => { if (id === 'jefe-expuesto') mareos.push(motor.levelState.jefe.dura); } });
  assert.ok(mareos[0] >= H.HONDON.ticks.aturdido + H.HONDON.leccion);
  Object.assign(L.jefe, { estado: 'aturdido', x: 10, y: 6, t: 5, dura: 6, carril: [], camino: [] });
  L.snake = L.snake.map((c, i) => ({ x: 2, y: 2 + i }));
  L.dir = { x: 0, y: -1 };
  m.tick();
  assert.equal(L.jefe.estado, 'hundirse');
  assert.ok(L.fuga.lados.length > 3);
});

test('chocar con el cuerpo o el borde cuesta cola, no la partida; corta, sí se pierde', () => {
  for (const kind of ['cuerpo', 'borde', 'muro']) {
    const { motor: m, registro } = encuentro(4);
    const L = m.levelState;
    const choque = { nx: 0, ny: 0, kind };
    m.run.shieldUses = 0;
    m.resolveCollision(choque);
    assert.equal(L.snake.length, H.HONDON.largoInicial - H.HONDON.golpe);
    assert.equal(L.invuln, CONFIG.shield.invulnTicks);
    assert.equal(L.jefe.medidas.golpes, 1); // sin la marca «sin golpes»
    L.snake.length = H.HONDON.golpe + H.HONDON.minimo - 1;
    m.resolveCollision(choque);
    assert.equal(m.state, 'dying');
    assert.equal(m.endPayload.choque, kind);
    assert.equal(registro.eventos.filter((e) => e.id === 'cola-perdida').length, 1);
  }
  const normal = crearPartida(Motor, { save: guardadoPorDefecto(), opciones: { semilla: 'NORMAL' } }).motor;
  normal.loadLevel(3);
  normal.state = 'playing';
  normal.run.shieldUses = 0;
  normal.resolveCollision({ nx: 0, ny: 0, kind: 'cuerpo' });
  assert.equal(normal.state, 'dying', 'fuera del jefe, chocar sigue matando');
});

test('nadie se queda atascado: quieta contra el borde o encerrada, acaba saliendo o perdiendo', () => {
  for (const cuerpo of [
    Array.from({ length: 24 }, (_, i) => ({ x: 19 - (i % 12), y: i < 12 ? 10 : 11 })).map((c, i) => (i < 12 ? c : { x: 8 + (i - 12), y: 11 })),
    // Caracol: la cabeza está dentro y no tiene por dónde salir.
    [[5, 5], [5, 4], [6, 4], [6, 5], [6, 6], [5, 6], [4, 6], [4, 5], [4, 4], [4, 3], [5, 3], [6, 3], [7, 3], [7, 4], [7, 5], [7, 6]].map(([x, y]) => ({ x, y })),
  ]) {
    const { motor: m } = encuentro(9);
    const L = m.levelState;
    m.run.shieldUses = 0;
    L.snake = cuerpo;
    L.prevSnake = cuerpo.map((c) => ({ ...c }));
    L.dir = { x: 1, y: 0 };
    let reloj = 9000;
    m.loop(reloj);
    let i = 0;
    for (; i < 1200 && m.state === 'playing'; i += 1) m.loop(reloj += 50);
    assert.notEqual(m.state, 'playing', 'sin tocar nada, la partida acaba');
  }
});

test('va tras el nivel 5, da su premio una sola vez y lleva al refugio', () => {
  const guardados = [];
  const { motor: m, registro, avanzar } = crearPartida(Motor, {
    save: guardadoPorDefecto(), opciones: { semilla: 'CAMINO' }, onCheckpoint: (a) => guardados.push(a),
  });
  m.loadLevel(5);
  m.completeLevel();
  avanzar(CONFIG.transition.ms + 50);
  assert.ok(m.levelState.jefe);
  assert.equal(m.run.cleared, 5);
  assert.equal(registro.foto.jefe.nombre, 'Hondón');
  assert.equal(registro.foto.hazard, null);

  const L = m.levelState;
  Object.assign(L.jefe, { vida: 0, estado: 'libre' });
  L.exit = { ...L.snake[0] };
  L.exitUnlocked = true;
  m.jugar?.();
  const antes = m.run.coins;
  const delaCampana = m.azar.cartas;
  m.completeLevel();
  assert.equal(m.state, 'choosing');
  assert.equal(m.run.coins, antes + 250);
  assert.ok(guardados.at(-1).jefes.hondon, 'el premio se guarda antes de elegir la carta');
  m.chooseCard(m.offer[0]);
  assert.equal(m.run.coins, antes + 250);
  assert.equal(m.azar.cartas, delaCampana);
  avanzar(CONFIG.transition.ms + 50);
  assert.equal(m.state, 'rest');
});

test('los retos no tienen jefe', () => {
  const { motor: m, avanzar } = crearPartida(Motor, { save: guardadoPorDefecto(), opciones: { semilla: 'GRAN22', reto: 'travesia' } });
  m.loadLevel(5);
  m.completeLevel();
  avanzar(CONFIG.transition.ms + 50);
  assert.equal(m.state, 'rest');
});

test('ante Hondón no hay derrumbe, combo ni monedas por comer', () => {
  const { motor: m, avanzar } = encuentro(5);
  const L = m.levelState;
  const antes = m.run.coins;
  m.eatApple({ type: 'normal' }, { ...L.snake[0] });
  assert.equal(m.run.coins, antes);
  assert.equal(m.run.combo, 0);
  assert.equal(m.run.offerCounter, 0);
  avanzar(3000);
  assert.equal(L.hazard.covered, 0);
});

test('decidir si hay salida cuesta poco aunque no la haya', () => {
  const snake = Array.from({ length: 24 }, (_, i) => ({ x: 10 - (i % 12), y: 10 + Math.floor(i / 12) }));
  const muro = (x, y) => x < 0 || y < 0 || x > 19 || y > 19;
  const carril = Array.from({ length: 400 }, (_, i) => ({ x: i % 20, y: Math.floor(i / 20) }));
  const t0 = performance.now();
  for (let i = 0; i < 20; i += 1) assert.equal(H.haySalida({ snake, dir: { x: 1, y: 0 }, muro }, { x: 3, y: 3 }, carril, 12, 9), false);
  assert.ok((performance.now() - t0) / 20 < 20);
});

test('las marcas se guardan, mejoran y sobreviven a exportar o a un cierre', () => {
  const base = guardadoPorDefecto();
  assert.deepEqual(base.jefes, {});
  const fin = { coins: 10, level: 6, maxLevel: 6, won: false };
  const uno = acciones.registrarResultado(base, { ...fin, jefes: { hondon: { vencido: true, ms: 70000, sinGolpes: false, seguidos: true } } }).guardado;
  const dos = acciones.registrarResultado(uno, { ...fin, jefes: { hondon: { vencido: true, ms: 55000, sinGolpes: true, seguidos: false } } }).guardado;
  const esperado = { hondon: { veces: 2, mejorMs: 55000, sinGolpes: true, seguidos: true } };
  assert.deepEqual(dos.jefes, esperado);
  assert.deepEqual(sanear(JSON.parse(JSON.stringify(dos))).jefes, esperado);
  // Perder ante él solo lo da por conocido y no borra marcas.
  const visto = acciones.registrarResultado(base, { ...fin, jefes: { hondon: { vencido: false } } }).guardado;
  assert.deepEqual(sanear(visto).jefes, { hondon: { veces: 0, mejorMs: 0, sinGolpes: false, seguidos: false } });
  assert.deepEqual(acciones.registrarResultado(dos, { ...fin, jefes: { hondon: { vencido: false } } }).guardado.jefes, esperado);
  // Un guardado de la 1.1.0 no trae el campo.
  const { jefes, ...viejo } = base;
  assert.deepEqual(jefes, sanear(migrar(viejo)).jefes);
  assert.deepEqual(sanear({ ...base, jefes: { otro: { veces: 3 }, hondon: 'x' } }).jefes, {});
  // La app se cierra después de vencerlo.
  const { guardado } = acciones.empezarPartida(base);
  const medio = sanear(acciones.anotarAvance(guardado, { coins: 300, level: 5, superados: 5, jefes: { hondon: { vencido: true, ms: 60000, sinGolpes: true, seguidos: true } } }));
  assert.equal(acciones.cerrarPartidaInterrumpida(medio).guardado.jefes.hondon.veces, 1);
});
