// La guía del cerco dice la verdad: los huecos que marca son exactamente los que faltan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar } from './util/cargar.mjs';

const { guiaCerco, guiaHondon, guiaTopillo, zonaDesde, casillas } = await cargar(`
  export * from './src/game/encuentros/cerco.js';
  export { zonaDesde, casillas } from './src/game/encuentros/hondon.js';
`);
const borde = (x, y) => x < 0 || y < 0 || x > 19 || y > 19;
const mismas = (a, b) => a.x === b.x && a.y === b.y;

// Tablero al azar con hasta cuatro columnas de 2×2 y una serpiente enredada.
function tablero(azar) {
  const piedra = new Set();
  for (let i = azar(5); i > 0; i -= 1) {
    const [x, y] = [azar(19), azar(19)];
    [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => piedra.add((y + b) * 100 + x + a));
  }
  const muro = (x, y) => borde(x, y) || piedra.has(y * 100 + x);
  const snake = [{ x: azar(20), y: azar(20) }];
  const largo = 4 + azar(26);
  for (let i = 0; i < largo * 4 && snake.length < largo; i += 1) {
    const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][azar(4)];
    const c = { x: snake[0].x + dx, y: snake[0].y + dy };
    if (!muro(c.x, c.y) && !snake.some((s) => mismas(s, c))) snake.unshift(c);
  }
  return { muro, snake };
}

test('tapar los huecos marcados siempre lo rodea, y no sobra ninguno', () => {
  let n = 7;
  const azar = (max) => { n = (Math.imul(n, 1103515245) + 12345) & 0x7fffffff; return (n >> 8) % max; };
  let aMedias = 0;
  for (let i = 0; i < 4000; i += 1) {
    const m = tablero(azar);
    const c = { x: 1 + azar(18), y: 1 + azar(18) };
    const origen = i % 2 ? [c] : casillas(c.x, c.y);
    const tope = i % 2 ? 13 : 29;
    if (origen.some((o) => m.muro(o.x, o.y) || m.snake.some((s) => mismas(s, o)))) continue;
    const { huecos } = guiaCerco(m, c, origen, tope);
    const rodeadoCon = (extra) => zonaDesde({ ...m, snake: [...m.snake, ...extra] }, origen, tope).length <= tope;
    assert.equal(huecos.length === 0, rodeadoCon([]));
    assert.ok(rodeadoCon(huecos));
    huecos.forEach((h) => {
      assert.ok(!m.muro(h.x, h.y) && !m.snake.some((s) => mismas(s, h)));
      assert.ok(!rodeadoCon(huecos.filter((o) => o !== h)), 'sobra un hueco');
    });
    if (huecos.length && huecos.length < (i % 2 ? 4 : 12)) aMedias += 1;
  }
  assert.ok(aMedias > 200, `solo ${aMedias} cercos a medias`);
});

test('muros y bordes ya cuentan como cerrados', () => {
  const m = { muro: borde, snake: [{ x: 3, y: 3 }] };
  const faltan = (x, y) => guiaHondon(m, { x, y }).huecos.length;
  assert.deepEqual([faltan(10, 10), faltan(18, 10), faltan(18, 18)], [12, 9, 6]);
  assert.equal(guiaTopillo(m, { x: 10, y: 10 }).huecos.length, 4);
});

test('avisa cuando el cuerpo no alcanza para dar la vuelta', () => {
  const corto = (largo, x, y) => guiaHondon({ muro: borde, snake: Array.from({ length: largo }, (_, i) => ({ x: i, y: 0 })) }, { x, y }).corto;
  assert.deepEqual([corto(14, 10, 10), corto(15, 10, 10), corto(9, 18, 10), corto(10, 18, 10)], [true, false, true, false]);
});
