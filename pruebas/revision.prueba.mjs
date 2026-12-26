// Fallos encontrados por la revisión independiente del 26-12-2026. Que no vuelvan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, crearPartida, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const { Motor, G, A, M, PuertaToques } = await cargar(`
  export { default as Motor } from './src/game/engine.js';
  export * as G from './src/game/save.js';
  export * as A from './src/game/acciones.js';
  export * as M from './src/game/metas.js';
  export { PuertaToques } from './src/lib/toques.js';
`);
const partida = (extra = {}) => {
  const p = crearPartida(Motor, { save: G.guardadoPorDefecto(), opciones: { semilla: 'REVISA' }, ...extra });
  p.jugar();
  return p;
};
const tecla = (motor, key) => {
  let retenida = false;
  motor.handleKey({ key, repeat: false, preventDefault: () => { retenida = true; } });
  return retenida;
};

test('soltar el dedo que abrió la pausa no pulsa nada; el siguiente toque sí', () => {
  const p = new PuertaToques(0, 1000);
  assert.equal(p.admite(1200), false);
  p.bajar(1500);
  assert.equal(p.admite(1560), true);
  assert.equal(new PuertaToques(0, 1000).admite(1200, false), true, 'el teclado no trae dedo');
});

test('un toque rápido al morir no se salta el informe', () => {
  const p = new PuertaToques(400, 1000);
  p.bajar(1250);
  assert.equal(p.admite(1300), false);
  assert.equal(p.admite(1450), false, 'bajó antes de tiempo');
  assert.equal(p.admite(1300, false), false, 'tampoco con el teclado');
  p.bajar(1600);
  assert.equal(p.admite(1650), true);
});

test('cerrar la app durante la celebración conserva la victoria', () => {
  let save = A.empezarPartida(G.guardadoPorDefecto()).guardado;
  const { motor } = partida({ onFinal: (r) => { save = A.registrarResultado(save, r).guardado; } });
  motor.levelState.n = 10;
  motor.completeLevel();
  assert.equal(motor.state, 'celebrando');
  const { guardado } = A.cerrarPartidaInterrumpida(G.sanear(JSON.parse(JSON.stringify(save))));
  assert.equal(guardado.estadisticas.victorias, 1);
  assert.ok(guardado.coins > 0);
});

test('con un menú delante, Espacio y las flechas son del menú', () => {
  const { motor } = partida();
  assert.equal(tecla(motor, ' '), true);
  motor.pause();
  assert.equal(tecla(motor, ' '), false);
  assert.equal(tecla(motor, 'ArrowUp'), false);
  assert.equal(tecla(motor, 'Escape'), true);
  motor.state = 'choosing';
  assert.equal(tecla(motor, ' '), false);
});

test('el derrumbe señala el segmento que alcanza, no la cabeza', () => {
  const { motor } = partida();
  const L = motor.levelState;
  const h = L.hazard;
  h.dir = 'down';
  h.covered = 5;
  L.snake = [{ x: 8, y: 9 }, { x: 8, y: 8 }, { x: 8, y: 7 }, { x: 8, y: 6 }, { x: 8, y: 5 }];
  const fila = (s) => ({ down: s.y, up: L.rows - 1 - s.y, left: L.cols - 1 - s.x, right: s.x }[h.dir]);
  h.covered = fila(L.snake.at(-1));
  motor.advanceHazard();
  assert.equal(motor.state, 'dying');
  assert.deepEqual({ x: motor.deathCell.x, y: motor.deathCell.y }, { x: 8, y: 5 });
});

test('el linaje dorado también cuenta si la primera manzana se come con Salto', () => {
  const { motor } = partida();
  motor.run.linaje = { id: 'dorado', familia: 'Valor', rango: 1 };
  const sinComer = motor.crecimiento({ type: 'normal' });
  motor.levelState.comidas = 1;
  assert.equal(sinComer - motor.crecimiento({ type: 'normal' }), 2);
});

test('una carta de valor abre la trampilla en el acto', () => {
  const { motor } = partida();
  const L = motor.levelState;
  motor.run.cards = { escamas: 1 };
  L.snake = Array.from({ length: motor.minExitLength() }, (_, i) => ({ x: 10, y: 3 + (i % 14) }));
  assert.equal(L.exitUnlocked, false);
  motor.run.cards = {};
  motor.effectiveTarget = () => motor.w() * L.snake.length;
  motor.state = 'choosing';
  motor.chooseCard('escamas');
  assert.equal(L.exitUnlocked, true);
});

test('el informe no propone dos veces la misma meta', () => {
  const save = { ...G.guardadoPorDefecto(), maxLevel: 5 };
  const sin = M.criaturaCercana(save);
  assert.equal(sin.id, 'brote');
  assert.notEqual(M.criaturaCercana(save, ['refugio'])?.id, 'brote');
});
