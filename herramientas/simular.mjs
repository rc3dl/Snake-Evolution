// Compara el balance con partidas automáticas.
//   npm run simular             → 100 partidas por perfil
//   npm run simular -- 300      → 300 partidas por perfil
//   npm run simular -- 50 nueva → solo los perfiles cuyo nombre contiene «nueva»
//   AJUSTES='{"hazard":{"initialDelay":60}}' npm run simular → prueba otros números sin tocar config.js
import { cargar, prepararNavegador } from '../pruebas/util/cargar.mjs';
import { jugarPartida } from './bot.mjs';

prepararNavegador();
const { GameEngine, guardadoPorDefecto, TREE, nodeMax, CONFIG } = await cargar(`
  export { default as GameEngine } from './src/game/engine.js';
  export { CONFIG } from './src/game/config.js';
  export { guardadoPorDefecto } from './src/game/save.js';
  export { TREE, nodeMax } from './src/game/tree.js';
`);

const mezclar = (destino, cambios) => Object.entries(cambios).forEach(([k, v]) => {
  if (v && typeof v === 'object' && !Array.isArray(v)) mezclar(destino[k], v);
  else destino[k] = v;
});
if (process.env.AJUSTES) mezclar(CONFIG, JSON.parse(process.env.AJUSTES));

const VALOR = ['escamas', 'banquete', 'gloton', 'ceniza', 'codicia', 'escudo', 'radar'];
const partidas = Number(process.argv[2]) || 100;
const filtro = process.argv[3] || '';
const completo = Object.fromEntries(TREE.filter((n) => n.kind !== 'root').map((n) => [n.id, nodeMax(n)]));
const medio = Object.fromEntries(Object.entries(completo).map(([id, n]) => [id, Math.floor(n / 2)]).filter(([, n]) => n));

const perfiles = {
  'nueva, al azar': {},
  'nueva, elige valor': { prefiere: VALOR },
  'nueva, sin despistes': { prefiere: VALOR, despiste: 0 },
  'mitad del árbol': { tree: medio, prefiere: VALOR },
  'árbol completo': { tree: completo, prefiere: VALOR },
  'árbol completo, arena': { tree: completo, prefiere: VALOR, opciones: { challenge: true } },
  'nueva, arena': { prefiere: VALOR, opciones: { challenge: true } },
  'nueva, mapas clásicos': { prefiere: VALOR, opciones: { caminos: 'clasicos' } },
};
const mediana = (v) => [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0;

for (const [nombre, { tree = {}, ...resto }] of Object.entries(perfiles)) {
  if (!nombre.includes(filtro)) continue;
  const save = { ...guardadoPorDefecto(), tree };
  const r = Array.from({ length: partidas }, (_, i) => jugarPartida(GameEngine, { save, semilla: i + 1, ...resto }));
  const supera = Array.from({ length: 10 }, (_, i) =>
    Math.round((100 * r.filter((p) => (p.won ? 10 : p.maxLevel - 1) > i).length) / partidas));
  const t = r.reduce((s, p) => ({ j: s.j + p.tiempos.jugando, t: s.t + p.tiempos.jugando + p.tiempos.cuenta + p.tiempos.eligiendo }), { j: 0, t: 0 });
  const motivos = {};
  r.filter((p) => !p.won).forEach((p) => { const k = p.reason === 'hazard' ? 'derrumbe' : p.choque || p.reason; motivos[k] = (motivos[k] || 0) + 1; });
  const porNivel = (campo, f = 1) => Array.from({ length: 10 }, (_, i) =>
    Math.round(mediana(r.map((p) => p.niveles[i]).filter(Boolean).map((x) => x[campo])) / f)).join(' ');
  console.log(`\n${nombre}`);
  console.log(`  supera n1..n10 %: ${supera.join(' ')}`);
  console.log(`  monedas (mediana) ${Math.round(mediana(r.map((p) => p.coins)))} · minutos ${(mediana(r.map((p) => (p.tiempos.jugando + p.tiempos.cuenta + p.tiempos.eligiendo) / 60000))).toFixed(1)} · jugando ${Math.round((100 * t.j) / t.t)} %`);
  console.log(`  segundos por nivel: ${porNivel('ms', 1000)} · longitud: ${porNivel('L')}`);
  const vistos = r.filter((p) => p.jefe.visto);
  const vencidos = vistos.filter((p) => p.jefe.vencido);
  console.log(`  Hondón: vencido ${vencidos.length} de ${vistos.length} · ${Math.round(mediana(vencidos.map((p) => p.jefe.ms)) / 1000)} s`);
  console.log(`  derrotas: ${JSON.stringify(motivos)}`);
}
