// Progresión: linajes, brasas, hitos, metas, tramos y compatibilidad de los guardados.
import test from 'node:test';
import assert from 'node:assert/strict';
import { cargar, prepararNavegador } from './util/cargar.mjs';

prepararNavegador();
const M = await cargar(`
  export * as L from './src/game/linajes.js';
  export * as B from './src/game/brasas.js';
  export * as H from './src/game/hitos.js';
  export * as T from './src/game/metas.js';
  export * as R from './src/game/tramos.js';
  export * as A from './src/game/acciones.js';
  export * as S from './src/game/aspectos.js';
  export * as G from './src/game/save.js';
  export { RELICS } from './src/game/config.js';
  export { CARD_DEFS } from './src/game/cards.js';
  export { chestSlots } from './src/game/chests.js';
  export { ICONOS_JUEGO } from './src/components/ui/iconosJuego.js';
  export { ICONOS } from './src/components/ui/iconosPixel.js';
`);
const { L, B, H, T, R, A, S, G } = M;
const base = G.guardadoPorDefecto();
const con = (e, mas = {}) => ({ ...base, ...mas, estadisticas: { ...base.estadisticas, ...e } });
const cartasDe = (familia) => Object.keys(M.CARD_DEFS).filter((id) => M.CARD_DEFS[id].type === familia);

test('cada linaje se puede completar con las cartas de su familia', () => {
  Object.entries(L.LINAJES).forEach(([familia, l]) => {
    const maximo = L.puntosLinaje(Object.fromEntries(cartasDe(familia).map((id) => [id, M.CARD_DEFS[id].levels.length])))[familia];
    assert.ok(maximo >= l.rangos[1], `${familia}: ${maximo} de ${l.rangos[1]}`);
    assert.equal(L.rangoDe(familia, l.rangos[0] - 1), 0);
    assert.equal(L.rangoDe(familia, l.rangos[0]), 1);
    assert.equal(L.rangoDe(familia, l.rangos[1]), L.RANGO_MAXIMO);
    assert.equal(l.desc.length, L.RANGO_MAXIMO);
    assert.equal(l.valores.length, L.RANGO_MAXIMO);
  });
});

test('las brasas suman reglas, nunca quitan las anteriores', () => {
  const cero = B.reglasBrasa(0);
  assert.deepEqual(cero, { derrumbe: 1, segmentos: 0, cartas: 0, retraso: 0, manzanas: 0, monedas: 1 });
  for (let n = 1; n <= B.BRASAS.length; n += 1) {
    const [a, b] = [B.reglasBrasa(n - 1), B.reglasBrasa(n)];
    assert.ok(b.monedas > a.monedas);
    assert.ok(b.derrumbe >= a.derrumbe && b.segmentos >= a.segmentos && b.cartas <= a.cartas && b.retraso <= a.retraso && b.manzanas >= a.manzanas);
  }
});

test('las brasas no se encienden sin haber ganado ni se saltan', () => {
  assert.strictEqual(A.ponerBrasa(base, 1), base);
  const gano = con({ victorias: 1 });
  assert.equal(A.ponerBrasa(gano, 1).brasas.puesta, 1);
  assert.strictEqual(A.ponerBrasa(gano, 2), gano);
  assert.equal(A.ponerBrasa({ ...gano, brasas: { superada: 1, puesta: 1 } }, 2).brasas.puesta, 2);
});

test('hitos: ids únicos, icono y premio válidos; con los cofres salen las ocho reliquias', () => {
  assert.equal(new Set(H.HITOS.map((h) => h.id)).size, H.HITOS.length);
  H.HITOS.forEach((h) => {
    assert.ok(M.ICONOS_JUEGO[h.icono] || M.ICONOS[h.icono], h.icono);
    assert.ok(H.FAMILIAS_HITO[h.familia], h.familia);
    assert.ok(h.monedas > 0 && h.meta > 0);
    if (h.reliquia) assert.ok(M.RELICS[h.reliquia], h.reliquia);
    assert.equal(H.progresoHito(base, h), 0, `${h.id} empieza en cero`);
  });
  assert.equal(new Set(H.HITOS.map((h) => h.reliquia).filter(Boolean)).size + M.chestSlots(base).length >= Object.keys(M.RELICS).length, true);
});

test('todos los aspectos se pueden conseguir y ninguno sale gratis', () => {
  Object.entries(S.ASPECTOS).forEach(([id, a]) => {
    if (id === S.ASPECTO_INICIAL) return;
    assert.equal(S.tieneAspecto(base, id), false, id);
    assert.ok(a.precio > 0 || a.logro || H.HITOS.some((h) => h.id === a.hito), id);
  });
});

test('cobrar un hito da su aspecto una sola vez y se puede llevar puesto', () => {
  const listo = { ...base, maxLevel: 6 };
  const cobrado = A.reclamarHito(listo, 'refugio');
  assert.ok(cobrado.coins > listo.coins);
  assert.equal(S.tieneAspecto(cobrado, 'brote'), true);
  assert.strictEqual(A.reclamarHito(cobrado, 'refugio'), cobrado);
  const puesto = G.sanear({ ...cobrado, aspectos: { ...cobrado.aspectos, puesto: 'brote' } });
  assert.equal(puesto.aspectos.puesto, 'brote');
});

test('la meta principal: primero lo que se puede cobrar, luego la fijada, luego la más cercana', () => {
  const s = con({ comboMax: 19 }, { maxLevel: 2, hitos: ['primeraTrampilla'] });
  assert.equal(T.metaPrincipal({ ...s, metaFijada: 'granBanquete' }).id, 'granBanquete');
  assert.equal(T.metaPrincipal({ ...s, metaFijada: 'granBanquete', maxLevel: 6 }).lista, true);
  assert.equal(T.metaPrincipal(s).id, 'granRacha');
  assert.equal(T.metasAbiertas(s).some((m) => m.id.startsWith('brasa')), false, 'sin ganar no se habla de brasas');
});

test('el informe solo enseña avances reales', () => {
  const antes = con({ manzanas: 100, comboMax: 12 });
  const despues = con({ manzanas: 140, comboMax: 12 });
  const ids = T.avancesHitos(antes, despues, 9).map((m) => m.id);
  assert.ok(ids.includes('apetitoVoraz'));
  assert.ok(!ids.includes('granRacha'));
  assert.deepEqual(T.avancesHitos(antes, antes, 9), []);
});

test('la criatura más cercana no propone una brasa antes de ganar', () => {
  const casi = con({}, { hitos: ['refugio', 'todosLosLinajes'], aspectos: { propios: ['esmeralda', 'brasa', 'escarcha', 'hueso', 'amatista'], puesto: 'esmeralda' } });
  assert.equal(T.criaturaCercana(casi).id, 'abismo');
  assert.equal(T.criaturaCercana({ ...casi, estadisticas: { ...casi.estadisticas, victorias: 1 } }).id, 'quetzal');
  assert.equal(T.criaturaCercana({ ...casi, estadisticas: { ...casi.estadisticas, victorias: 1 }, hitos: [...casi.hitos, 'brasa1'] }), null);
});

test('un tramo solo es nuevo la primera vez', () => {
  assert.equal(R.tramoNuevo({ ...base, maxLevel: 2 }, { ...base, maxLevel: 3 }).id, 'raigambre');
  assert.equal(R.tramoNuevo({ ...base, maxLevel: 3 }, { ...base, maxLevel: 5 }), null);
  assert.equal(R.tramoNuevo({ ...base, maxLevel: 2 }, { ...base, maxLevel: 7 }).id, 'cisterna');
  assert.equal(R.tramoNuevo({ ...base, maxLevel: 10 }, con({ victorias: 1 }, { maxLevel: 10 })).recuerdo.id, 'estandarte');
  for (let n = 1; n <= 10; n += 1) assert.ok(R.tramoDe(n).desde <= n && R.tramoDe(n).hasta >= n);
});

test('un guardado v4 anterior entra sin perder nada y con lo nuevo vacío', () => {
  const viejo = JSON.parse(JSON.stringify({ ...base, coins: 777, maxLevel: 8, runs: 12, relics: ['cuenco'], hitos: ['apetitoVoraz'], estadisticas: { manzanas: 700, escapes: 3, comboMax: 11, cartasMax: 5, arenaMax: 2, victorias: 0 }, aspectos: { propios: ['esmeralda', 'brasa'], puesto: 'brasa' }, campoDeOtraVersion: { a: 1 } }));
  ['linajes', 'brasas', 'metaFijada'].forEach((k) => delete viejo[k]);
  const g = G.sanear(viejo);
  ['coins', 'maxLevel', 'runs', 'relics', 'hitos', 'aspectos'].forEach((k) => assert.deepEqual(g[k], viejo[k], k));
  assert.equal(g.estadisticas.manzanas, 700);
  assert.equal(g.estadisticas.doradas, 0);
  assert.deepEqual(g.linajes, {});
  assert.deepEqual(g.brasas, { superada: 0, puesta: 0 });
  assert.deepEqual(G.sanear(g), g, 'sanear dos veces da lo mismo');
});

test('datos dañados de progresión se corrigen', () => {
  const g = G.sanear({ ...base, linajes: { dorado: 99, inventado: 1 }, brasas: { superada: 50, puesta: 50 }, metaFijada: 'noexiste' });
  assert.ok(g.linajes.dorado <= L.RANGO_MAXIMO);
  assert.equal(g.linajes.inventado, undefined);
  assert.equal(g.brasas.puesta, 0, 'sin victorias no hay brasa puesta');
  assert.equal(g.metaFijada, null);
});

test('Hondón no se nombra hasta conocerlo y sus marcas salen del guardado', () => {
  const ids = (s) => T.metasAbiertas(s).map((m) => m.id);
  assert.ok(!ids(base).some((id) => id.startsWith('hondon')));
  const visto = G.sanear({ ...base, jefes: { hondon: { veces: 1, mejorMs: 59000, sinGolpes: 0, seguidos: 1 }, otro: {} } });
  assert.deepEqual(Object.keys(visto.jefes), ['hondon']);
  const hechos = H.HITOS.filter((h) => h.familia === 'jefe' && H.hitoListo(visto, h)).map((h) => h.id);
  assert.deepEqual(hechos, ['hondon', 'hondonRapido', 'hondonSeguido']);
});

test('los tramos que se cuentan cambian donde cambia el bioma, y al bajar se sabe a cuál se va', async () => {
  const { lienzoFalso } = await import('./util/cargar.mjs');
  const { Motor, biomaDe } = await cargar(`
    export { default as Motor } from './src/game/engine.js';
    export { biomaDe } from './src/game/biomas.js';
  `);
  for (let n = 2; n <= 10; n += 1) {
    assert.equal(R.tramoDe(n).desde === n, biomaDe(n) !== biomaDe(n - 1), `nivel ${n}`);
  }
  const destino = (nivel) => {
    const avisos = [];
    const m = new Motor({ canvas: lienzoFalso(), save: base, options: { amulets: [], consumibles: [], semilla: 'KMNPQR' }, onEvento: (id, d) => avisos.push([id, d]) });
    m.loadLevel(nivel);
    m.completeLevel();
    return avisos.find(([id]) => id === 'descenso')[1].siguiente;
  };
  assert.equal(destino(2), 3);
  assert.equal(destino(5), undefined, 'tras el 5 espera Hondón');
});
