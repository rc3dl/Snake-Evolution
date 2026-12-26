// Efectos de Hondón: cubren todos sus avisos, no tocan el combate y respetan el
// movimiento reducido. Sin pantalla.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cargar } from './util/cargar.mjs';

const { Efectos, Topillo, dibujarCuentaCarril, crear, presentar } = await cargar(`
  export { Efectos } from './src/game/dibujo/efectos.js';
  export { dibujarCuentaCarril } from './src/game/dibujo/efectosHondon.js';
  export * as Topillo from './src/game/encuentros/topillo.js';
  import './src/game/dibujo/efectosTopillo.js';
  export { crear, presentar } from './src/game/encuentros/hondon.js';
`);

const TIPOS = ['suelo', 'asoma', 'aviso', 'rebote', 'embestida', 'choque', 'expuesto', 'cerco', 'seLibra', 'seHunde', 'golpe', 'vencido'];
const montar = (reducido) => {
  const jefe = crear({ sitio: { x: 10, y: 5 }, azar: () => 0.5, ajuste: 0 });
  jefe.mira = { x: 0, y: 1 };
  jefe.carril = [9, 10, 11].flatMap((x) => [7, 8, 9].map((y) => ({ x, y })));
  const engine = {
    state: 'playing',
    options: {},
    run: { combo: 0 },
    time: 70,
    lastTickAt: 0,
    tps: () => 7,
    comboMult: () => 1,
    hazardWarnRatio: () => 0,
    levelState: { n: 5, cols: 20, rows: 20, tick: 1, jefe, dir: { x: 1, y: 0 }, effects: {}, exit: { x: 10, y: 5 }, snake: Array.from({ length: 12 }, (_, i) => ({ x: 14 - i, y: 16 })), hazard: { dir: 'up', covered: 0, freeze: 0 } },
    visuales: new Efectos({ reducido }),
  };
  engine.pasar = (ms) => { for (let t = 0; t < ms; t += 16) { engine.visuales.avanzar(16, engine); } };
  engine.pasar(16);
  return engine;
};

test('Todos los avisos de Hondón se presentan sin cambiar el combate', () => {
  for (const reducido of [false, true]) {
    for (const estado of ['asomar', 'escuchar', 'aviso', 'embestir', 'aturdido', 'apretado', 'libre']) {
      const e = montar(reducido);
      e.levelState.jefe.estado = estado;
      const avisos = TIPOS.flatMap((tipo) => presentar({ tipo, ticks: 8, contra: 'piedra', quedan: 2, casillas: e.levelState.jefe.carril }, e.levelState.jefe, 7));
      const antes = JSON.stringify(e.levelState);
      avisos.forEach(([id, d]) => e.visuales.evento(id, d));
      e.pasar(2600);
      assert.equal(JSON.stringify(e.levelState), antes);
    }
  }
});

test('El golpe enseña cuántos segmentos ha costado', () => {
  const e = montar(false);
  const piel = e.levelState.snake.splice(-5);
  e.visuales.evento('cola-perdida', { ...e.levelState.snake[0], piel });
  assert.equal(e.visuales.rotulos.at(-1).texto, '−5');
});

test('Con movimiento reducido queda marcada la salida y nada viaja', () => {
  const e = montar(true);
  e.levelState.jefe.estado = 'libre';
  e.visuales.evento('jefe-derrota', { x: 10, y: 5 });
  e.pasar(4000);
  assert.ok(e.visuales.marcos.some((m) => m.x === 10 && m.y === 5));
  assert.equal(e.visuales.particulas.filter((p) => p.vida > 0).length, 0);
  assert.deepEqual(e.visuales.sacudida(), { x: 0, y: 0 });
});

test('La cuenta del carril nunca se sale de la zona que hace daño y la llena al final', () => {
  for (const mira of [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }]) {
    const e = montar(false);
    const j = Object.assign(e.levelState.jefe, { estado: 'aviso', t: 0, dura: 12, x: 10, y: 10, mira });
    j.carril = [-1, 0, 1].flatMap((l) => [2, 3, 4, 5].map((a) => ({ x: 10 + mira.x * a - mira.y * l, y: 10 + mira.y * a + mira.x * l })));
    const xs = j.carril.map((c) => c.x * 16);
    const ys = j.carril.map((c) => c.y * 16);
    const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 16, Math.max(...ys) + 16];
    for (const t of [0, 5, 12]) {
      j.t = t;
      const trazos = [];
      dibujarCuentaCarril({ fillRect: (...r) => trazos.push(r) }, j, 0);
      assert.equal(trazos.length, 2);
      trazos.forEach(([x, y, w, h]) => {
        assert.ok(x >= x0 && y >= y0 && x + w <= x1 && y + h <= y1, JSON.stringify({ mira, t, x, y, w, h }));
        assert.equal(Math.max(w, h) >= 64, t === 12);
      });
    }
  }
});

test('Los topillos usan todos sus avisos, sin temblor y sin cambiar el nivel', () => {
  for (const reducido of [false, true]) {
    const e = montar(reducido);
    delete e.levelState.jefe;
    const p = Object.assign(Topillo.crear({ nivel: 5, azar: () => 0.5 }), { x: 8, y: 8, estado: 'correr' });
    e.levelState.topillo = p;
    e.pasar(16);
    const antes = JSON.stringify(e.levelState);
    for (const tipo of ['asoma', 'corre', 'choca', 'mareado', 'rodeado', 'huye']) {
      Topillo.presentar({ tipo, x: 8, y: 8, ticks: 9, contra: 'cuerpo' }, 7).forEach(([id, d]) => e.visuales.evento(id, d));
      assert.deepEqual(e.visuales.sacudida(), { x: 0, y: 0 }, tipo);
      for (let t = 0; t < 600; t += 16) { e.visuales.avanzar(16, e); }
    }
    assert.equal(JSON.stringify(e.levelState), antes);
  }
});

test('Las hojas y sus fichas coinciden', () => {
  ['efectos-hondon', 'efectos-topillo'].forEach((hoja) => {
    const ruta = (n) => new URL(`../src/assets/sprites/${hoja}.${n}`, import.meta.url);
    const png = readFileSync(ruta('png'));
    Object.entries(JSON.parse(readFileSync(ruta('json')))).forEach(([n, h]) => assert.ok(h.w * h.n <= png.readUInt32BE(16) && h.y + h.h <= png.readUInt32BE(20), n));
  });
});
