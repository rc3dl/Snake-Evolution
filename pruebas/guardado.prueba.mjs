// Guardado: migraciones, copia, exportar/importar, partida interrumpida,
// hitos, retos y aspectos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, prepararNavegador } from './util/cargar.mjs';

const almacen = prepararNavegador();
const { G, A, H, C, R, SAVE_KEY, TREE } = await cargar(`
  export * as G from './src/game/save.js';
  export * as A from './src/game/acciones.js';
  export * as H from './src/game/hitos.js';
  export * as C from './src/game/chests.js';
  export * as R from './src/game/retos.js';
  export { SAVE_KEY } from './src/game/config.js';
  export { TREE } from './src/game/tree.js';
`);
const base = G.guardadoPorDefecto();
const poner = (v, clave = SAVE_KEY) => almacen.datos.set(clave, typeof v === 'string' ? v : JSON.stringify(v));
test.beforeEach(() => { almacen.datos.clear(); almacen.fallar = false; });

// Guardado real de la versión publicada (v3).
const v3 = {
  version: 3, coins: 742, tree: { valorBase: 3, apetito: 2, margen: 1, racha: 1 },
  amuletsUnlocked: ['semilla', 'caparazon'], amuletSelected: 'caparazon',
  consumibles: { manzana: 1, pocima: 0, relanzar: 2 },
  loadout: { consumibles: ['relanzar', null], challenge: true, amulet2: null, relics: ['escama'] },
  relics: ['escama', 'brujula'], maxLevel: 6, bestScore: 900, runs: 14,
  log: [{ level: 6, coins: 900, maxLevel: 6, won: false, date: '2026-11-20' }], chestsClaimed: [0, 1],
};

test('v3 → v4 conserva todo y devuelve lo pagado de más en el árbol', () => {
  poner(v3);
  const { guardado: g, aviso } = G.cargarConDiagnostico();
  assert.equal(aviso, null);
  assert.equal(g.version, 4);
  for (const k of ['tree', 'amuletsUnlocked', 'amuletSelected', 'consumibles', 'loadout', 'relics', 'maxLevel', 'bestScore', 'runs', 'log', 'chestsClaimed']) {
    assert.deepEqual(g[k], v3[k], k);
  }
  assert.ok(g.coins >= v3.coins);
  assert.equal(g.coins, v3.coins + G.reembolsoArbol(v3.tree));
});

test('la devolución del árbol solo ocurre una vez', () => {
  poner(v3);
  const primera = G.cargarGuardado();
  G.guardarProgreso(primera);
  assert.equal(G.cargarGuardado().coins, primera.coins);
});

test('la devolución crece con las compras y nunca es negativa', () => {
  assert.equal(G.reembolsoArbol({}), 0);
  assert.equal(G.reembolsoArbol({ valorBase: 1 }), 0);
  const todo = Object.fromEntries(TREE.filter((n) => n.kind !== 'root').map((n) => [n.id, n.max || 1]));
  assert.ok(G.reembolsoArbol(todo) > G.reembolsoArbol(v3.tree));
});

test('versiones 1 y 2 y guardados sin versión también suben a la 4', () => {
  for (const version of [1, 2, undefined]) {
    poner({ version, coins: 55, maxLevel: 2 });
    const g = G.cargarGuardado();
    assert.equal(g.coins, 55);
    assert.equal(g.version, 4);
  }
});

test('dañado: se recupera de la copia y el dañado se conserva', () => {
  poner({ ...base, coins: 321 });
  G.cargarGuardado(); // deja la copia
  poner('{"coins": 32');
  const { guardado, aviso } = G.cargarConDiagnostico();
  assert.equal(aviso, 'recuperado');
  assert.equal(guardado.coins, 321);
  assert.equal(almacen.getItem(G.CLAVE_DANADO), '{"coins": 32');
});

test('dañado y sin copia: empieza de cero, avisa y conserva el dañado', () => {
  for (const texto of ['nada', '[]', '"hola"', '12']) {
    almacen.datos.clear();
    poner(texto);
    assert.equal(G.cargarConDiagnostico().aviso, 'danado', texto);
    assert.equal(almacen.getItem(G.CLAVE_DANADO), texto);
  }
  almacen.datos.clear();
  assert.equal(G.cargarConDiagnostico().aviso, null); // jugador nuevo: sin aviso
});

test('versión futura: se conserva aparte y no se pierden campos desconocidos', () => {
  const futuro = { ...base, version: 9, coins: 10, novedad: { a: 1 } };
  poner(futuro);
  const { guardado, aviso } = G.cargarConDiagnostico();
  assert.equal(aviso, 'futuro');
  assert.deepEqual(guardado.novedad, { a: 1 });
  assert.deepEqual(JSON.parse(almacen.getItem(G.CLAVE_FUTURO)), futuro);
});

test('K-29: si el dispositivo no deja guardar, se sabe', () => {
  assert.equal(G.guardarProgreso(base), true);
  almacen.fallar = true;
  assert.equal(G.guardarProgreso(base), false);
});

test('valores absurdos no rompen la carga', () => {
  poner({
    version: 4, coins: -5, tree: { valorBase: 999, inventado: 3 }, relics: ['ojo', 'ojo', 7], maxLevel: 'x', log: [null, 3, {}],
    loadout: null, ajustes: { musica: 40, dificultad: 'imposible', sensibilidad: 1 }, estadisticas: { manzanas: -1 },
    aspectos: { propios: ['nada'], puesto: 'abismo' }, adaptacion: { paso: 99, notas: [5, 1] }, retos: { nada: 1 }, partidaEnCurso: { coins: 'x' },
  });
  const g = G.cargarGuardado();
  assert.equal(g.coins, 0);
  assert.equal(g.tree.valorBase, 8);
  assert.deepEqual(g.relics, ['ojo']);
  assert.deepEqual(g.ajustes, base.ajustes);
  assert.deepEqual(g.aspectos, base.aspectos);
  assert.deepEqual(g.adaptacion, { paso: 3, notas: [1] });
  assert.deepEqual(g.retos, {});
});

test('exportar e importar: ida y vuelta, y rechazo de textos malos', () => {
  const g = { ...G.sanear(v3), coins: 77, nota: 'ñandú ✓' };
  const texto = G.exportarGuardado(g);
  assert.deepEqual(G.importarGuardado(texto).guardado, G.sanear(g));
  assert.ok(G.importarGuardado(`  ${texto.slice(0, 40)}\n${texto.slice(40)} `).guardado, 'tolera saltos de línea');
  for (const malo of ['', 'hola', texto.slice(0, -3), texto.replace('A', 'B'), 'SNAKE4.e30.x']) {
    assert.ok(G.importarGuardado(malo).error, malo.slice(0, 20));
  }
});

test('K-26: cerrar la app a mitad no pierde lo ganado', () => {
  const inicio = { ...base, consumibles: { ...base.consumibles, pocima: 1 }, loadout: { ...base.loadout, consumibles: ['pocima', null] } };
  const { guardado } = A.empezarPartida(inicio);
  assert.equal(guardado.consumibles.pocima, 0);

  // Sin superar ningún nivel: se devuelven los consumibles y no cuenta.
  const nada = A.cerrarPartidaInterrumpida(guardado);
  assert.equal(nada.guardado.consumibles.pocima, 1);
  assert.equal(nada.guardado.runs, 0);

  // Con dos niveles superados: monedas, nivel y registro.
  G.guardarProgreso(A.anotarAvance(guardado, { coins: 210.4, level: 3, superados: 2, semilla: 'ABC234' }));
  const { guardado: cobrado } = A.cerrarPartidaInterrumpida(G.cargarGuardado(), '2026-12-25');
  assert.equal(cobrado.coins, 210);
  assert.equal(cobrado.maxLevel, 3);
  assert.equal(cobrado.runs, 1);
  assert.equal(cobrado.log[0].interrumpida, true);
  assert.equal(cobrado.log[0].semilla, 'ABC234');
  assert.equal(cobrado.partidaEnCurso, null);
  assert.equal(A.cerrarPartidaInterrumpida(cobrado).guardado, cobrado, 'solo se cobra una vez');
});

test('K-05: con cofres e hitos se consiguen las ocho reliquias', () => {
  let g = { ...base, maxLevel: 10, estadisticas: { manzanas: 600, escapes: 3, comboMax: 20, cartasMax: 8, arenaMax: 5, victorias: 1 } };
  C.chestSlots(g).forEach((_, i) => { g = A.reclamarCofre(g, i); });
  H.HITOS.forEach((h) => { g = A.reclamarHito(g, h.id); });
  assert.equal(new Set(g.relics).size, 8);
  assert.equal(A.reclamarHito(g, 'granRacha'), g, 'un hito se cobra una vez');
  assert.equal(A.reclamarHito(base, 'granRacha'), base, 'sin cumplir no se cobra');
  const extra = C.chestSlots({ tree: { cofreExtra: 1 } }).at(-1);
  assert.ok(extra.level <= 10, 'el cofre extra se puede alcanzar');
});

test('abrir un cofre no se puede repetir ni sin nivel suficiente', () => {
  const g = { ...base, maxLevel: 10 };
  const una = A.reclamarCofre(g, 0);
  assert.equal(una.relics.length, 1);
  assert.equal(A.reclamarCofre(una, 0), una);
  assert.equal(A.reclamarCofre(base, 0), base);
  assert.equal(A.reclamarCofre(g, 99), g);
});

test('retos: en igualdad, premio una sola vez y sin tocar el progreso normal', () => {
  const g = { ...base, coins: 10, tree: { valorBase: 8 }, consumibles: { manzana: 3, pocima: 3, relanzar: 3 } };
  for (const reto of R.RETOS) {
    const o = A.prepararReto(g, reto.id);
    assert.deepEqual(o.save.tree, {});
    const a = A.registrarReto(g, { reto: reto.id, won: true, superados: reto.meta });
    assert.equal(a.ganancia, reto.premio);
    const b = A.registrarReto(a.guardado, { reto: reto.id, won: true, superados: reto.meta });
    assert.equal(b.ganancia, 0);
    assert.equal(b.guardado.maxLevel, 0);
  }
});

test('aspectos: se compran una vez y el del final solo se gana', () => {
  const g = A.elegirAspecto({ ...base, coins: 1000 }, 'brasa');
  assert.equal(g.coins, 200);
  assert.equal(g.aspectos.puesto, 'brasa');
  const vuelta = A.elegirAspecto(A.elegirAspecto(g, 'esmeralda'), 'brasa');
  assert.equal(vuelta.coins, 200);
  assert.equal(A.elegirAspecto({ ...base, coins: 1e6 }, 'abismo').aspectos.puesto, 'esmeralda');
  const ganadora = { ...base, estadisticas: { ...base.estadisticas, victorias: 1 } };
  assert.equal(G.sanear(A.elegirAspecto(ganadora, 'abismo')).aspectos.puesto, 'abismo');
});
