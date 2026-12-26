// Obras del campamento: precios, orden, guardado y que ninguna dé ventaja.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const { O, G, A, T, TREE, nodeMax } = await cargar(`
  export * as O from './src/game/obras.js';
  export * as G from './src/game/save.js';
  export * as A from './src/game/acciones.js';
  export * as T from './src/game/metas.js';
  export { TREE, nodeMax } from './src/game/tree.js';
`);
const base = G.guardadoPorDefecto();
const rico = { ...base, coins: 100000, maxLevel: 10, estadisticas: { ...base.estadisticas, victorias: 1 } };

test('las etapas van en orden y se cobra el precio exacto una vez', () => {
  assert.strictEqual(O.hacerObra(rico, 'tesoro2'), rico);
  const uno = O.hacerObra(rico, 'tesoro1');
  assert.equal(uno.coins, rico.coins - O.OBRA_POR_ID.tesoro1.precio);
  assert.equal(uno.obras.puestas.tesoro, 'tesoro1');
  assert.strictEqual(O.hacerObra(uno, 'tesoro1'), uno);
  assert.equal(O.hacerObra(uno, 'tesoro2').obras.puestas.tesoro, 'tesoro2');
});

test('sin monedas, sin nivel o sin victoria no se hace nada', () => {
  assert.strictEqual(O.hacerObra({ ...rico, coins: 399 }, 'tesoro1').obras.hechas.length, 0);
  const novato = { ...base, coins: 100000, maxLevel: 2 };
  ['jade', 'columnas1', 'aurora', 'telaBrasa', 'eclipse', 'noexiste'].forEach((id) => assert.strictEqual(O.hacerObra(novato, id), novato, id));
  assert.equal(O.obraCerrada(novato, O.OBRA_POR_ID.jade), 'Llega al nivel 3');
});

test('con todo abierto se pueden hacer las catorce y cambiar gratis', () => {
  const lleno = O.OBRAS.reduce((s, o) => O.hacerObra(s, o.id), rico);
  assert.equal(lleno.obras.hechas.length, O.OBRAS.length);
  assert.equal(rico.coins - lleno.coins, 52000);
  const jade = O.ponerObra(lleno, 'jade');
  assert.equal(jade.obras.puestas.fuego, 'jade');
  assert.equal(O.ponerObra(jade, 'jade').obras.puestas.fuego, undefined);
  assert.equal(jade.coins, lleno.coins);
});

test('una obra no cambia nada de la partida', () => {
  const con = O.hacerObra(rico, 'tesoro1');
  const quitar = ({ save, semilla: _s, ...o }) => { const { obras: _o, coins: _c, ...resto } = save; return { ...o, save: resto }; };
  assert.deepEqual(quitar(A.prepararPartida(con).opciones), quitar(A.prepararPartida(rico).opciones));
});

test('guardados sin obras o con datos dañados', () => {
  const { obras: _obras, ...viejo } = base;
  assert.deepEqual(G.sanear(viejo).obras, { hechas: [], puestas: {} });
  const roto = G.sanear({ ...base, obras: { hechas: ['jade', 'jade', 'x', 5, 'constructor'], puestas: { fuego: 'luna', cielo: 'jade', otro: 'jade' } } });
  assert.deepEqual(roto.obras, { hechas: ['jade'], puestas: {} });
});

test('solo se propone como meta con el árbol completo', () => {
  const clases = (s) => T.metasAbiertas(s).map((m) => m.clase);
  assert.ok(!clases(rico).includes('obra'));
  const arbol = Object.fromEntries(TREE.map((n) => [n.id, nodeMax(n)]));
  assert.ok(clases({ ...rico, tree: arbol }).includes('obra'));
});
