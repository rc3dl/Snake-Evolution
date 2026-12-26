// Que la serpiente se vea avanzar sin tirones: nunca hacia atrás, sin cruzar el
// tablero con el Túnel y sin perder fotogramas. Mira lo dibujado, no la lógica.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, crearPartida, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const { Motor, avanceDelPaso, guardadoPorDefecto, P, criaturaDe } = await cargar(`
  export { default as Motor } from './src/game/engine.js';
  export { avanceDelPaso } from './src/game/dibujo/paso.js';
  export { guardadoPorDefecto } from './src/game/save.js';
  export * as P from './src/game/serpiente/serpientePixel.js';
  export { criaturaDe } from './src/game/serpiente/criaturas/index.js';
`);

/** Serpiente recta en un tablero vacío, ya en marcha. `dibujos`: un dato por dibujo. */
function montar({ x = 4, y = 10, movil = false } = {}) {
  const { motor: m, registro } = crearPartida(Motor, { save: guardadoPorDefecto(), opciones: { semilla: 'KMNPQR' } });
  const L = m.levelState;
  L.grid.forEach((f) => f.fill(0));
  Object.assign(L, { apples: [{ x: 0, y: 0, type: 'normal' }], exit: { x: 0, y: 19 }, movers: [], temps: [], sweep: null, dir: { x: 1, y: 0 } });
  L.snake = Array.from({ length: 4 }, (_, i) => ({ x: x - i, y }));
  L.prevSnake = L.snake.map((c) => ({ ...c }));
  Object.assign(L.hazard, { dir: 'up', covered: 0, delay: 1e9 });
  Object.defineProperty(m, 'isMobile', { get: () => movil, set() {} });
  m.state = 'playing';
  const dibujos = [];
  m.draw = () => {
    const { cabeza } = P.plan({ celdas: L.snake, previas: L.prevSnake, t: avanceDelPaso(m), dir: L.dir });
    dibujos.push({ ...cabeza, reloj: m.last, tick: L.tick });
  };
  let reloj = m.last;
  const correr = (ms, hz = 60, ruido = () => 0) => {
    const fin = reloj + ms;
    for (let i = 1; reloj + 1000 / hz <= fin; i += 1) { reloj += 1000 / hz; m.loop(reloj + ruido(i)); }
  };
  return { m, L, registro, dibujos, correr };
}

const avances = (d) => d.slice(1).map((q, i) => q.x - d[i].x);

test('cambiar de velocidad a medio paso no la hace retroceder', () => {
  for (const efecto of ['freno', 'impulso', 'invuln']) {
    for (const cuando of [30, 60, 90, 120]) {
      const p = montar();
      p.correr(400 + cuando);
      if (efecto === 'invuln') p.L.invuln = 6; else p.L.effects[efecto] = 6;
      p.correr(500);
      assert.ok(Math.min(...avances(p.dibujos)) >= 0, `${efecto} a ${cuando} ms: ${avances(p.dibujos)}`);
      // Ni se adelanta de golpe: a 1,5 veces la velocidad son menos de 5 px por fotograma.
      assert.ok(Math.max(...avances(p.dibujos)) <= 5, `${efecto} a ${cuando} ms: ${avances(p.dibujos)}`);
    }
  }
});

test('con el Túnel sale por un borde y entra por el otro, sin cruzar el tablero', () => {
  for (const [desde, dir, eje] of [[{ x: 18, y: 10 }, { x: 1, y: 0 }, 'x'], [{ x: 1, y: 10 }, { x: -1, y: 0 }, 'x'], [{ x: 10, y: 18 }, { x: 0, y: 1 }, 'y'], [{ x: 10, y: 1 }, { x: 0, y: -1 }, 'y']]) {
    const p = montar();
    p.L.tunnel = 1;
    p.L.dir = dir;
    p.L.snake = Array.from({ length: 3 }, (_, i) => ({ x: desde.x - dir.x * i, y: desde.y - dir.y * i }));
    p.L.prevSnake = p.L.snake.map((c) => ({ ...c }));
    p.correr(700);
    assert.equal(p.L.tunnel, 0);
    const enMedio = p.dibujos.filter((d) => d[eje] > 5 * 16 && d[eje] < 14 * 16);
    assert.deepEqual(enMedio, []);
  }
  const plan = P.plan({ celdas: [{ x: 0, y: 3 }, { x: 19, y: 3 }], previas: [{ x: 19, y: 3 }, { x: 18, y: 3 }], t: 0.5, dir: { x: 1, y: 0 } });
  assert.deepEqual([plan.cabeza, plan.sale], [{ x: -8, y: 48 }, { x: 19 * 16 + 8, y: 48 }]);
});

test('en el móvil no se pierden fotogramas, tampoco con un reloj irregular', () => {
  // Fotogramas de pantalla que puede ocupar cada dibujo.
  for (const [hz, cada] of [[59.9, 1], [60, 1], [60.1, 1], [90, 1], [100, 1], [120, 2]]) {
    const p = montar({ x: 3, movil: true });
    p.correr(1500, hz, (i) => ((i * 7) % 5) * 0.08 - 0.16);
    const huecos = p.dibujos.slice(1).map((d, i) => Math.round((d.reloj - p.dibujos[i].reloj) / (1000 / hz)));
    assert.ok(huecos.length > 60 && huecos.every((h) => h === cada), `${hz} Hz: ${huecos}`);
  }
});

test('tras un giro a tiempo sale en el acto', () => {
  const p = montar({ x: 17 });
  p.correr(200);
  while (!p.L.grace) p.correr(17);
  const { tick } = p.L;
  p.m.queueDir({ x: 0, y: 1 });
  p.correr(34);
  assert.equal(p.L.grace, null);
  assert.equal(p.L.tick, tick + 1);
  assert.equal(p.L.snake[0].y, 11);
});

test('la serpiente larga reutiliza sus piezas y se ve igual que sin caché', () => {
  // Lienzo mínimo que recuerda sus píxeles.
  globalThis.ImageData = class { constructor(datos) { this.datos = datos; } };
  let creados = 0;
  globalThis.document = { createElement: () => { creados += 1; const c = { getContext: () => ({ putImageData: (i) => { c.datos = i.datos; } }) }; return c; } };
  const criatura = criaturaDe('esmeralda');
  while (!P.precalentar(criatura, 50));
  const recta = (n, x) => Array.from({ length: n }, (_, i) => ({ x: x - i, y: 5 }));
  const pintar = (n, x, t) => {
    const trazos = [];
    P.dibujarSerpiente({ globalAlpha: 1, drawImage: (c, sx, sy, w, h, dx, dy) => trazos.push({ c, sx, sy, w, dx, dy }) }, { criatura, celdas: recta(n, x), previas: recta(n, x - 1), t, dir: { x: 1, y: 0 } });
    return trazos;
  };
  // El cuerpo encendido también está preparado: el primer combo no da un tirón.
  creados = 0;
  for (let k = 0; k <= 16; k += 1) P.dibujarSerpiente({ globalAlpha: 1, drawImage() {} }, { criatura, celdas: recta(20, 60), previas: recta(20, 59), t: k / 16, dir: { x: 1, y: 0 }, modo: 'encendido' });
  assert.ok(creados <= 16, `encenderse obligó a dibujar ${creados} lienzos nuevos`);

  creados = 0;
  for (let n = 5; n < 45; n += 1) for (let k = 0; k <= 16; k += 1) pintar(n, 60, k / 16);
  assert.ok(creados <= 40, `crecer obligó a dibujar ${creados} lienzos nuevos`);

  for (const n of [3, 4, 9, 14]) {
    for (const k of [0, 5, 11, 16]) {
      const { piezas, largo } = P.plan({ celdas: recta(n, 60), previas: recta(n, 59), t: k / 16, dir: { x: 1, y: 0 } });
      const trazos = pintar(n, 60, k / 16);
      const cuerpo = trazos.slice(piezas.length + 1, piezas.length * 2 + 1); // tras las sombras
      piezas.forEach((p, i) => {
        const bien = P.pixelesCuerpo(criatura, p.hacia, p.desde, p.s0, largo, 0, 'normal', null);
        const { c, sx, sy } = cuerpo[i];
        for (let y = 0; y < 16; y += 1) {
          for (let x = 0; x < 16; x += 1) {
            const a = ((y + sy) * c.width + x + sx) * 4;
            const b = (y * 16 + x) * 4;
            for (let q = 0; q < 4; q += 1) assert.equal(c.datos[a + q], bien[b + q], `largo ${n}, avance ${k}, pieza ${i}, (${x}, ${y})`);
          }
        }
      });
    }
  }
});
