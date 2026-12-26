// Los topillos enseñan a rodear: no dañan, no estorban e ignorarlos no cambia nada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, crearPartida, prepararNavegador } from './util/cargar.mjs';
import { jugarPartida } from '../herramientas/bot.mjs';

prepararNavegador();
const { Motor, T, pasoTopillo, guardadoPorDefecto } = await cargar(`
  export { default as Motor } from './src/game/engine.js';
  export * as T from './src/game/encuentros/topillo.js';
  export { pasoTopillo } from './src/game/encuentros/encuentro.js';
  export { guardadoPorDefecto } from './src/game/save.js';
`);

const save = guardadoPorDefecto();
const partida = (opciones, eventos) => crearPartida(Motor, { save, opciones, ...eventos });

test('ignorarlos deja la partida idéntica', () => {
  let comparadas = 0;
  for (let s = 1; s <= 14; s += 1) {
    const jugar = (topillos) => {
      let huella = '';
      let rodeado = false;
      class Traza extends Motor {
        tick() {
          super.tick();
          const h = this.levelState.snake[0];
          huella += `${h.x},${h.y};`;
          rodeado ||= Boolean(this.levelState.topillo?.feliz);
        }
      }
      const { coins } = jugarPartida(Traza, { save, semilla: s, opciones: { jefes: false, topillos } });
      return { huella, coins, rodeado };
    };
    const con = jugar(true);
    if (con.rodeado) continue; // el bot lo rodeó sin querer
    comparadas += 1;
    const sin = jugar(false);
    assert.equal(con.huella, sin.huella, `semilla ${s}`);
    assert.equal(con.coins, sin.coins);
  }
  assert.ok(comparadas >= 10);
});

test('solo salen en los niveles 4 y 5, y nunca en un reto', () => {
  const { motor } = partida({ semilla: 'TOPO' });
  for (let n = 1; n <= 10; n += 1) {
    motor.loadLevel(n);
    assert.equal(Boolean(motor.levelState.topillo), n === 4 || n === 5, `nivel ${n}`);
  }
  const reto = partida({ semilla: 'GRAN22', reto: 'travesia' }).motor;
  reto.loadLevel(4);
  assert.equal(reto.levelState.topillo, null);
});

test('asoman con cuerpo suficiente y sitio alrededor, y nunca son sólidos', () => {
  for (let s = 1; s <= 60; s += 1) {
    let salidas = 0;
    let motor = null;
    ({ motor } = partida({ semilla: `T${s}` }, { onEvento: (id, d) => {
      if (id !== 'topillo-asoma') return;
      salidas += 1;
      assert.equal(motor.isSolid(d.x, d.y), false);
      assert.ok(!motor.snakeAt(d.x, d.y));
    } }));
    motor.loadLevel(s % 2 ? 4 : 5);
    const L = motor.levelState;
    for (let i = 0; i < 60; i += 1) pasoTopillo(motor);
    assert.equal(L.topillo.estado, 'lejos', 'sin largo no asoma');
    while (L.snake.length < 12) L.snake.push({ ...L.snake.at(-1) });
    for (let i = 0; i < 400; i += 1) pasoTopillo(motor);
    assert.ok(salidas <= T.TOPILLO.veces);
    assert.equal(L.topillo.estado, 'fuera');
  }
});

test('rodearlo suelta una manzana dorada una sola vez; pisarlo solo lo espanta', () => {
  const colocar = (snake) => {
    const { motor, registro, jugar } = partida({ semilla: 'CERCO' });
    motor.loadLevel(4);
    jugar();
    const L = motor.levelState;
    L.grid.forEach((fila) => fila.fill(0));
    Object.assign(L, { movers: [], temps: [], apples: [], snake: snake.map(([x, y]) => ({ x, y })) });
    Object.assign(L.topillo, { estado: 'dormir', x: 5, y: 5, dura: 70, t: 0 });
    registro.eventos.length = 0;
    return { motor, L, ids: () => registro.eventos.map((e) => e.id).filter((id) => id.startsWith('topillo-')) };
  };
  const anillo = colocar([[4, 4], [5, 4], [6, 4], [6, 5], [6, 6], [5, 6], [4, 6], [4, 5]]);
  for (let i = 0; i < 200; i += 1) pasoTopillo(anillo.motor);
  assert.deepEqual(anillo.ids(), ['topillo-rodeado']);
  assert.deepEqual(anillo.L.apples.map((a) => a.type), ['gold']);

  const pisado = colocar([[5, 5], [4, 5]]);
  const { shieldUses } = pisado.motor.run;
  pasoTopillo(pisado.motor);
  assert.deepEqual(pisado.ids(), ['topillo-huye']);
  assert.equal(pisado.motor.run.shieldUses, shieldUses);
  assert.equal(pisado.motor.state, 'playing');
});

test('dicen qué hacer con ellos, una vez por nivel y solo a quien no ha vencido a Hondón', () => {
  const avisos = (guardado) => {
    const dichos = [];
    const { motor } = crearPartida(Motor, { save: guardado, opciones: { semilla: 'TOPO' } });
    motor.notify = (t) => dichos.push(t);
    motor.loadLevel(4);
    const L = motor.levelState;
    while (L.snake.length < 12) L.snake.push({ ...L.snake.at(-1) });
    for (let i = 0; i < 400; i += 1) pasoTopillo(motor);
    return dichos.filter((t) => t.startsWith('Está dormido'));
  };
  assert.equal(avisos(save).length, 1);
  assert.equal(avisos({ ...save, jefes: { hondon: { veces: 1 } } }).length, 0);
});
