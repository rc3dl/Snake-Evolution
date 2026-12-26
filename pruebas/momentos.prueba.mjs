// Momentos de progresión que se celebran: despertar un linaje y entrar en un tramo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, lienzoFalso, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const { Motor, CARD_DEFS, COLOR_LINAJE, LINAJES, dibujarLinaje, guardadoPorDefecto } = await cargar(`
  export { default as Motor } from './src/game/engine.js';
  export { CARD_DEFS } from './src/game/cards.js';
  export { COLOR_LINAJE } from './src/game/dibujo/efectos.js';
  export { LINAJES } from './src/game/linajes.js';
  export { dibujarLinaje } from './src/game/dibujo/linajeEnTablero.js';
  export { guardadoPorDefecto } from './src/game/save.js';
`);
const montar = (avisos, opciones = {}) => new Motor({
  canvas: lienzoFalso(), save: guardadoPorDefecto(), options: { amulets: [], consumibles: [], semilla: 'KMNPQR', ...opciones }, onEvento: (id, d) => avisos.push([id, d]),
});

test('cada linaje tiene su color y avisa una vez al despertar y otra en su plenitud', () => {
  Object.entries(LINAJES).forEach(([familia, l]) => {
    assert.ok(COLOR_LINAJE[l.id], l.id);
    const avisos = [];
    const m = montar(avisos);
    m.loadLevel(1);
    Object.keys(CARD_DEFS).filter((id) => CARD_DEFS[id].type === familia).forEach((id) => {
      CARD_DEFS[id].levels.forEach(() => {
        m.state = 'choosing';
        m.offer = [id];
        m.chooseCard(id);
      });
    });
    const suyos = avisos.filter(([id]) => id === 'linaje-despierta').map(([, d]) => d);
    assert.deepEqual(suyos.map((d) => [d.id, d.rango]), [[l.id, 1], [l.id, 2]]);
    assert.ok(suyos.every((d) => Number.isInteger(d.x) && Number.isInteger(d.y)));
  });
});

test('el emblema nunca se sale del tablero', () => {
  for (const [x, y] of [[0, 0], [19, 0], [0, 19], [19, 19], [10, 2]]) {
    const m = montar([]);
    m.loadLevel(1);
    const L = m.levelState;
    L.snake = [{ x, y }, { x: x ? x - 1 : 1, y }];
    L.prevSnake = L.snake;
    m.visuales.linaje = { id: 'viento', rango: 2, desde: -400, dura: 960 };
    const dibujos = [];
    dibujarLinaje({ fillRect() {}, drawImage: (im, ...r) => dibujos.push(r) }, m, 1, () => 'icono');
    assert.equal(dibujos.length, 1);
    const [ix, iy, w, h] = dibujos[0];
    assert.ok(ix >= 0 && iy >= 0 && ix + w <= 320 && iy + h <= 320, `${x},${y}: ${ix},${iy}`);
  }
});
