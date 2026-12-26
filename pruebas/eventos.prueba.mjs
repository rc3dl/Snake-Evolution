// Avisos del motor a la imagen, el sonido y la vibración (docs/evolucion/EVENTOS.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, crearPartida, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const { Motor, guardado, vibracionDe, crearVibrador, EVENTOS_CON_SONIDO } = await cargar(`
  export { default as Motor } from './src/game/engine.js';
  export * as guardado from './src/game/save.js';
  export { vibracionDe, crearVibrador } from './src/lib/vibraciones.js';
  export { EVENTOS_CON_SONIDO } from './src/audio/eventos.js';
`);
const partida = (opciones = {}) => {
  const p = crearPartida(Motor, { save: guardado.guardadoPorDefecto(), opciones: { semilla: 'EVENTA', ...opciones } });
  p.ids = () => p.registro.eventos.map((e) => e.id);
  p.ultimo = (id) => p.registro.eventos.filter((e) => e.id === id).at(-1);
  return p;
};
const enFila = (L, x, y, n = 3) => {
  L.snake = Array.from({ length: n }, (_, i) => ({ x: x - i, y }));
  L.prevSnake = L.snake.map((c) => ({ ...c }));
  L.dir = { x: 1, y: 0 };
};

test('la cuenta atrás avisa 2, 1 y 0, una vez cada uno', () => {
  const { registro, avanzar } = partida();
  avanzar(2100);
  assert.deepEqual(registro.eventos.filter((e) => e.id === 'cuenta').map((e) => e.n), [2, 1, 0]);
});

test('la manzana dice cuándo se ve el mordisco, y el tramo de combo va detrás', () => {
  const { motor, registro, jugar, ids } = partida();
  jugar();
  motor.run.combo = 4;
  motor.eatApple({ type: 'normal' }, { x: 5, y: 5 });
  const m = registro.eventos.find((e) => e.id === 'manzana');
  assert.ok(m.contactoMs > 30 && m.contactoMs < 80);
  assert.equal(m.combo, 5);
  assert.equal(registro.eventos.find((e) => e.id === 'combo-tramo').mult, 2);
  assert.ok(ids().indexOf('manzana') < ids().indexOf('combo-tramo'));
});

test('el derrumbe avisa una vez por fila y siempre antes de caer', () => {
  const { motor, registro, jugar } = partida();
  jugar();
  motor.levelState.hazard.delay = 0;
  for (let i = 0; i < 700 && motor.levelState.hazard.covered < 3; i += 1) motor.stepHazard(50);
  const filas = registro.eventos.filter((e) => e.id.startsWith('derrumbe-'));
  assert.deepEqual(filas.slice(0, 6).map((e) => `${e.id.slice(9)}${e.fila}`), ['aviso0', 'avance0', 'aviso1', 'avance1', 'aviso2', 'avance2']);
  assert.ok(filas[0].ms > 1000 && Number.isFinite(filas[0].distancia));
});

test('en pausa no se avisa de nada', () => {
  const { motor, registro, jugar, avanzar } = partida();
  jugar();
  motor.pause();
  const antes = registro.eventos.length;
  avanzar(5000);
  assert.equal(registro.eventos.length, antes);
  assert.equal(registro.eventos.at(-1).id, 'pausa');
});

test('la victoria guarda antes de celebrar y se puede saltar, pero no sin querer', () => {
  const orden = [];
  const { motor, registro, jugar, avanzar } = crearPartida(Motor, {
    save: guardado.guardadoPorDefecto(),
    onFinal: (r) => orden.push(r.won ? 'guardar' : 'mal'),
    onEvento: (id) => orden.push(id),
  });
  jugar();
  motor.levelState.n = 10;
  motor.completeLevel();
  assert.ok(orden.indexOf('guardar') >= 0 && orden.indexOf('guardar') < orden.indexOf('victoria'));
  assert.equal(motor.saltarFinal(), true);
  avanzar(100);
  assert.equal(registro.fin, null);
  avanzar(300);
  motor.saltarFinal();
  avanzar(20);
  assert.equal(registro.fin.won, true);
});

test('la muerte avisa una sola vez; abandonar no suena a muerte', () => {
  const p = partida();
  p.jugar();
  p.motor.finish(false, 'wall', 'muro');
  p.motor.finish(false, 'wall', 'muro');
  assert.equal(p.ids().filter((id) => id === 'muerte').length, 1);
  p.avanzar(700);
  assert.equal(p.registro.fin.won, false);
  const q = partida();
  q.jugar();
  q.motor.quit();
  assert.ok(q.registro.fin && !q.ids().includes('muerte'));
});

test('imagen, sonido y vibración no cambian la partida: misma semilla y mismas teclas', () => {
  const jugar = (opciones) => {
    const p = partida(opciones);
    p.jugar();
    const L = p.motor.levelState;
    enFila(L, 6, 9, 4);
    for (let i = 0; i < 60; i += 1) {
      p.motor.queueDir([{ x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }, { x: 1, y: 0 }][Math.floor(i / 4) % 4]);
      p.avanzar(160);
    }
    return JSON.stringify([p.motor.levelState.snake, p.motor.levelState.apples, p.motor.run.coins]);
  };
  assert.equal(jugar({ reducirMovimiento: false }), jugar({ reducirMovimiento: true }));
});

test('todo lo que suena existe en el motor', async () => {
  const { readFile } = await import('node:fs/promises');
  const codigo = (await readFile('src/game/engine.js', 'utf8')) + (await readFile('src/game/shield.js', 'utf8')) + (await readFile('src/game/encuentros/encuentro.js', 'utf8'));
  for (const id of EVENTOS_CON_SONIDO.filter((e) => !/^(jefe|topillo|linaje|hito)-/.test(e))) assert.ok(codigo.includes(`avisar('${id}'`), id);
});

test('vibración: lo cotidiano no corta lo importante', () => {
  const dado = [];
  let t = 0;
  const vibrar = crearVibrador((p) => dado.push(p), () => t);
  vibrar('escudo', {});
  vibrar('giro', {});
  t = 200;
  vibrar('giro', {});
  vibrar('manzana', { tipo: 'normal' });
  assert.deepEqual(dado, [[30, 40, 20], 10]);
  assert.equal(vibracionDe('derrumbe-avance', { distancia: 9 }), undefined);
});
