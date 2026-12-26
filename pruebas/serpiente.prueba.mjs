// Dibujo de la serpiente y sus criaturas: datos bien formados, recorrido sin
// huecos, contraste con cada bioma y compatibilidad con los guardados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const M = await cargar(`
  export * as P from './src/game/serpiente/serpientePixel.js';
  export { CRIATURAS } from './src/game/serpiente/criaturas/index.js';
  export { gestoDe } from './src/game/serpiente/serpienteEnTablero.js';
  export * as E from './src/game/serpiente/enemigos.js';
  export * as A from './src/game/aspectos.js';
  export * as G from './src/game/save.js';
`);
const { P, CRIATURAS, A, G } = M;
const R = { x: 1, y: 0 };
const DIRS = [R, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];
// Losa clara (la peor) de cada bioma, de REGLAS-VISUALES 1.0.
const SUELOS = { pradera: '#1f3729', raigambre: '#3a2a24', cisterna: '#1a3445', osario: '#32313a', fragua: '#262b31' };

const luz = (c) => c.map((v) => { const k = v / 255; return k <= 0.03928 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const opacos = (d) => { const o = []; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) o.push([d[i], d[i + 1], d[i + 2]]); return o; };

test('cada aspecto tiene su criatura y al revés', () => {
  assert.deepEqual(Object.keys(CRIATURAS).sort(), Object.keys(A.ASPECTOS).sort());
  Object.entries(CRIATURAS).forEach(([id, c]) => assert.equal(c.id, id));
});

test('todas las piezas se hornean y nada toca el borde del lienzo de la cabeza', () => {
  Object.values(CRIATURAS).forEach((c) => {
    c.cola.forEach((f) => f.forEach((fila) => assert.equal(fila.length, P.COLA, `${c.id}: cola`)));
    c.cuerpo.forEach((f) => f.forEach((fila) => assert.equal(fila.length % P.T, 0, `${c.id}: cuerpo`)));
    DIRS.forEach((d) => P.GESTOS.forEach((g) => {
      const px = P.pixelesCabeza(c, d, g);
      const L = P.LADO_CABEZA;
      for (let i = 0; i < L; i += 1) [[i, 0], [i, L - 1], [0, i], [L - 1, i]].forEach(([x, y]) => assert.equal(px[(y * L + x) * 4 + 3], 0, `${c.id} ${g}`));
    }));
  });
});

test('la masa principal contrasta 3:1 con el suelo de los cinco biomas', () => {
  Object.values(CRIATURAS).forEach((c) => {
    const px = opacos(P.pixelesCuerpo(c, R, DIRS[2], 8, 1e6));
    Object.entries(SUELOS).forEach(([b, s]) => {
      const bien = px.filter((p) => contraste(p, hex(s)) >= 3).length / px.length;
      assert.ok(bien >= 0.35, `${c.id} en ${b}: solo ${(bien * 100).toFixed(0)} % del cuerpo`);
    });
  });
});

test('el plan cubre el camino sin huecos ni saltos entre pasos', () => {
  const a = [{ x: 3, y: 1 }, { x: 2, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 2 }];
  const b = [{ x: 3, y: 2 }, a[0], a[1], a[2]];
  const fin = P.plan({ celdas: a, previas: a, t: 1, dir: R });
  const ini = P.plan({ celdas: b, previas: a, t: 0, dir: DIRS[1] });
  assert.deepEqual(ini.cabeza, fin.cabeza, 'la cabeza empieza donde acabó');
  assert.equal(ini.largo, fin.largo, 'la cola también');
  for (let t = 0; t <= 1; t += 1 / 16) {
    const p = P.plan({ celdas: b, previas: a, t, dir: DIRS[1] });
    assert.equal(p.largo, 48);
    assert.ok([p.cabeza.x, p.cabeza.y].every(Number.isInteger));
  }
});

test('al crecer la cola se queda quieta, aunque haya casillas repetidas', () => {
  const a = [{ x: 3, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 0 }];
  const b = [{ x: 4, y: 0 }, ...a, { x: 1, y: 0 }, { x: 1, y: 0 }];
  [0, 0.5, 1].forEach((t) => {
    const p = P.plan({ celdas: b, previas: a, t, dir: R });
    assert.equal(p.cabeza.x - p.largo, 16, `t=${t}`);
  });
});

test('el salto deja un hueco y no rompe el dibujo', () => {
  const a = [{ x: 3, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 0 }];
  const p = P.plan({ celdas: [{ x: 6, y: 0 }, a[0], a[1]], previas: a, t: 0.5, dir: R });
  assert.equal(p.cabeza.x, 72);
  p.piezas.forEach((q) => assert.equal(Math.abs(q.hacia.x) + Math.abs(q.hacia.y), 1));
});

test('gestos: comer, mirar al giro y morir mandan sobre el parpadeo', () => {
  const base = { cabeza: { x: 5, y: 5 }, dir: R, manzanas: [], tiempo: 10 };
  assert.equal(M.gestoDe(base), 'parpadeo');
  assert.equal(M.gestoDe({ ...base, quieta: true }), 'normal');
  assert.equal(M.gestoDe({ ...base, manzanas: [{ x: 7, y: 5 }] }), 'boca');
  assert.equal(M.gestoDe({ ...base, pendiente: DIRS[1] }), 'mira-der');
  assert.equal(M.gestoDe({ ...base, dir: DIRS[2], pendiente: DIRS[3] }), 'mira-izq');
  assert.equal(M.gestoDe({ ...base, muerta: true }), 'ko');
});

test('los guardados antiguos conservan su aspecto y los logros se respetan', () => {
  const base = G.guardadoPorDefecto();
  const viejo = G.sanear({ ...base, aspectos: { propios: ['esmeralda', 'brasa', 'hueso'], puesto: 'hueso' } });
  assert.deepEqual(viejo.aspectos, { propios: ['esmeralda', 'brasa', 'hueso'], puesto: 'hueso' });
  const pon = (puesto, e, hitos = []) => G.sanear({ ...base, hitos, estadisticas: { ...base.estadisticas, ...e }, aspectos: { propios: ['esmeralda'], puesto } }).aspectos.puesto;
  assert.equal(pon('quetzal', {}), 'esmeralda');
  assert.equal(pon('quetzal', {}, ['brasa1']), 'quetzal');
  assert.equal(pon('abismo', { victorias: 1 }), 'abismo');
  assert.equal(pon('noexiste', {}), 'esmeralda');
});

test('enemigos: uno por bioma, con rojo de peligro y sin salirse del lienzo', () => {
  assert.deepEqual(Object.keys(M.E.ENEMIGOS), Object.keys(SUELOS));
  Object.keys(SUELOS).forEach((b) => DIRS.forEach((d) => [0, 1, 2, 3, 4].forEach((i) => {
    const px = opacos(M.E.pixelesEnemigo(b, d, i));
    assert.equal(M.E.pixelesEnemigo(b, d, i).length, 24 * 24 * 4);
    assert.ok(px.filter((p) => p.join() === '228,81,58').length >= 20, `${b} ${i}: poco rojo`);
    assert.ok(px.filter((p) => contraste(p, hex(SUELOS[b])) >= 3).length / px.length > 0.35, `${b}: contraste`);
  })));
});
