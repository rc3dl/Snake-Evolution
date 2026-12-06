// Compara game/acciones.js con la lógica original de Home.jsx sobre muchos
// guardados y ids. Como el código del juego usa importaciones sin extensión,
// se empaqueta con esbuild (dependencia de Vite) antes de importarlo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = mkdtempSync(path.join(tmpdir(), 'snake-pruebas-'));
const entrada = path.join(tmp, 'entrada.js');
await import('node:fs').then(({ writeFileSync }) => writeFileSync(entrada, `
  export * as acciones from '${raiz}/src/game/acciones.js';
  export { original } from '${raiz}/pruebas/referencia/homeOriginal.js';
  export * as guardado from '${raiz}/src/game/save.js';
  export { CONFIG } from '${raiz}/src/game/config.js';
  export { TREE } from '${raiz}/src/game/tree.js';
  export { chestSlots } from '${raiz}/src/game/chests.js';
`));
await build({ entryPoints: [entrada], bundle: true, format: 'esm', platform: 'node', outfile: path.join(tmp, 'paquete.mjs'), alias: { '@': path.join(raiz, 'src') }, logLevel: 'error' });
// localStorage mínimo para save.js
const memoria = new Map();
globalThis.window = globalThis;   // save.js usa window.localStorage
globalThis.localStorage = { getItem: (k) => (memoria.has(k) ? memoria.get(k) : null), setItem: (k, v) => memoria.set(k, String(v)), removeItem: (k) => memoria.delete(k) };
const { acciones, original, guardado, CONFIG, TREE, chestSlots } = await import(pathToFileURL(path.join(tmp, 'paquete.mjs')));

const base = guardado.guardadoPorDefecto();
const amuletos = Object.keys(CONFIG.unlocks.amulets);
const consumibles = Object.keys(CONFIG.unlocks.consumibles);
const conRelicas = { ...base, relics: ['a', 'b', 'c', 'd'].slice(0, 4) };
const guardados = {
  'por defecto': base,
  'rico': { ...base, coins: 100000, maxLevel: 30, amuletsUnlocked: [...base.amuletsUnlocked, ...amuletos], consumibles: Object.fromEntries(consumibles.map((c) => [c, 3])) },
  'pobre': { ...base, coins: 3 },
  'con reliquias': { ...conRelicas, coins: 500, maxLevel: 12 },
  'partida avanzada': { ...base, coins: 12345, maxLevel: 9, runs: 7, bestScore: 400, log: Array.from({ length: 8 }, (_, i) => ({ level: i, coins: i, maxLevel: i, won: false, date: '2026-01-01' })) },
};
const igual = (nuevo, anterior, original_) => {
  // `null` en la referencia = el original no guardaba; en acciones = mismo objeto.
  if (anterior === null) assert.strictEqual(nuevo, original_, 'debía devolver el mismo guardado');
  else assert.deepStrictEqual(nuevo, anterior);
};

for (const [nombre, g] of Object.entries(guardados)) {
  test(`[${nombre}] comprar y equipar coinciden con el original`, () => {
    for (const id of amuletos) {
      igual(acciones.comprarAmuleto(g, id), original.buyAmulet(g, id), g);
      igual(acciones.elegirAmuleto(g, id), original.selectAmulet(g, id), g);
    }
    for (const id of consumibles) {
      igual(acciones.comprarConsumible(g, id), original.buyConsumible(g, id), g);
      igual(acciones.alternarConsumible(g, id), original.toggleConsumible(g, id), g);
    }
    igual(acciones.comprarAmuleto(g, 'noExiste'), original.buyAmulet(g, 'noExiste'), g);
    igual(acciones.alternarDesafio(g), original.toggleChallenge(g), g);
    for (const id of ['a', 'b', 'c', 'd', 'zzz']) igual(acciones.alternarReliquia(g, id), original.toggleRelic(g, id), g);
    for (const nodo of TREE) igual(acciones.comprarNodo(g, nodo.id), original.buyNodeAndSave(g, nodo.id), g);
  });

  test(`[${nombre}] cofres coinciden con el original (azar fijado)`, () => {
    const aleatorio = Math.random;
    try {
      for (let i = 0; i < chestSlots(g).length + 2; i++) {
        Math.random = () => 0.37; const nuevo = acciones.reclamarCofre(g, i);
        Math.random = () => 0.37; const ref = original.claimChest(g, i);
        igual(nuevo, ref, g);
      }
    } finally { Math.random = aleatorio; }
  });

  test(`[${nombre}] preparar partida y registrar resultado coinciden`, () => {
    const equipado = { ...g, loadout: { ...g.loadout, consumibles: consumibles.slice(0, 2), challenge: true }, consumibles: Object.fromEntries(consumibles.map((c) => [c, 1])) };
    for (const s of [g, equipado]) {
      const nueva = acciones.prepararPartida(s);
      const ref = original.startRun(s);
      assert.deepStrictEqual(nueva.guardado, ref.next);
      assert.deepStrictEqual(nueva.opciones, ref.runOptions);
      for (const res of [{ coins: 123.6, level: 4, maxLevel: 6, won: false }, { coins: -5, level: 1, maxLevel: 1, won: true }, { coins: 0, level: 0, maxLevel: 0 }]) {
        const a = acciones.registrarResultado(nueva.opciones.save, res, '2026-11-29');
        const b = original.handleEnd(ref.runOptions, s, res, '2026-11-29');
        assert.deepStrictEqual(a.guardado, b.next);
        assert.equal(a.ganancia, b.gain);
      }
    }
  });
}

test('abrir un cofre no se puede repetir ni sin nivel suficiente', () => {
  const g = { ...base, maxLevel: 99 };
  const una = acciones.reclamarCofre(g, 0);
  assert.notStrictEqual(una, g);
  assert.strictEqual(acciones.reclamarCofre(una, 0), una);
  assert.strictEqual(acciones.reclamarCofre({ ...base, maxLevel: 0 }, 0).chestsClaimed.length, 0);
});

test('guardar y cargar: ida y vuelta sin pérdidas', () => {
  const g = { ...guardados.rico, coins: 4321 };
  guardado.guardarProgreso(g);
  const cargado = guardado.cargarGuardado();
  assert.equal(cargado.coins, 4321);
  assert.equal(cargado.maxLevel, 30);
  guardado.guardarProgreso(cargado);
  assert.deepStrictEqual(guardado.cargarGuardado(), cargado);   // es estable
});

test('guardado corrupto: se recupera con valores por defecto', () => {
  memoria.set([...memoria.keys()][0], '{esto no es json');
  const aviso = console.warn; console.warn = () => {};
  try { assert.deepStrictEqual(guardado.cargarGuardado(), guardado.guardadoPorDefecto()); } finally { console.warn = aviso; }
});
