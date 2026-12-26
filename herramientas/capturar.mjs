// Capturas y medidas del juego real en un navegador.
//
//   npm run dev -- --port 5199          (en otra terminal)
//   npm run capturar -- <carpeta> [filtro] [--medir]
//
// Necesita Playwright, que no es dependencia del proyecto: se busca en el proyecto,
// en la instalación global y en @playwright/cli. Con --medir mide además cuánto
// cuesta dibujar un fotograma, con la CPU frenada para imitar un teléfono modesto
// (orienta y compara versiones; no sustituye a un teléfono de verdad).
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const URL_JUEGO = process.env.URL_JUEGO || 'http://localhost:5199/';
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const medir = process.argv.includes('--medir');
const carpeta = path.resolve(args[0] || 'capturas');
const filtro = args[1] || '';
mkdirSync(carpeta, { recursive: true });

function buscarPlaywright() {
  const raiz = execSync('npm root -g').toString().trim();
  for (const base of [process.cwd(), raiz, path.join(raiz, '@playwright', 'cli')]) {
    try { return createRequire(path.join(base, 'x.js'))('playwright'); } catch { /* siguiente */ }
  }
  throw new Error('No encuentro Playwright. Instálalo con: npm i -g @playwright/cli');
}

const MOVIL = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true };
const PEQUENO = { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const TUMBADO = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true };
const PC = { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 };

// Partida guardada de prueba: dinero y progreso para ver las pantallas con contenido.
const GUARDADO = {
  version: 4, coins: 5200, maxLevel: 7, runs: 12, relics: ['escama', 'ojo'],
  tree: { valorBase: 2 }, estadisticas: { manzanas: 420, escapes: 3, comboMax: 14, cartasMax: 6, arenaMax: 2, victorias: 0 },
  ajustes: { movimiento: 'completo', caminos: 'generados', dificultad: 'fija' },
};

// Se ejecuta en la página: localiza el motor y prepara la escena.
function preparar(o) {
  const lienzo = document.querySelector('.canvas-frame canvas');
  let fibra = lienzo[Object.keys(lienzo).find((k) => k.startsWith('__reactFiber'))];
  let motor = null;
  while (fibra && !motor) {
    for (let h = fibra.memoizedState; h && typeof h === 'object' && 'next' in h; h = h.next) {
      if (h.memoizedState?.current?.levelState) motor = h.memoizedState.current;
    }
    fibra = fibra.return;
  }
  window.motor = motor;
  motor.seed = o.semilla || 'CAPTUR'; // siempre los mismos mapas: las capturas se pueden comparar
  motor.lastGrids = [];
  if (o.nivel) motor.loadLevel(o.nivel);
  const L = motor.levelState;
  if (o.derrumbe) { L.hazard.delay = 0; L.hazard.covered = o.derrumbe; L.hazard.timer = motor.hazardInterval() - (o.aviso ?? 4); }
  if (o.temporales) L.temps.forEach((t, i) => { t.state = i % 2 ? 'warn' : 'solid'; t.timer = 0; });
  if (o.largo) {
    // Camino que no se pisa, buscado en profundidad.
    const usado = new Set();
    const k = (x, y) => `${x},${y}`;
    const libre = (x, y) => x > 0 && y > 0 && x < L.cols - 1 && y < L.rows - 1 && !motor.isSolid(x, y) && !motor.hazardCovers(x, y)
      && motor.hazardRowsLeft(x, y) > 2 && !usado.has(k(x, y)) && !(x === L.exit.x && y === L.exit.y);
    let pasos = 0;
    const camino = [];
    let mejor = [];
    const andar = (x, y, dx, dy) => {
      pasos += 1;
      usado.add(k(x, y)); camino.push({ x, y });
      if (camino.length > mejor.length) mejor = [...camino];
      if (camino.length >= o.largo) return true;
      if (pasos > 40000) return false;
      const recto = camino.length % 6 !== 0;
      const dirs = [[dx, dy], [dy, dx], [-dy, -dx]];
      if (!recto) dirs.push(dirs.shift());
      for (const [a, b] of dirs) if (libre(x + a, y + b) && andar(x + a, y + b, a, b)) return true;
      usado.delete(k(x, y)); camino.pop();
      return false;
    };
    const c = L.snake[0];
    andar(c.x, c.y, -L.dir.x, -L.dir.y);
    L.snake = mejor; L.prevSnake = mejor.map((p) => ({ ...p }));
    motor.checkExitUnlock();
  }
  if (o.manzanas) ['gold', 'crystal'].forEach((t) => motor.spawnApple(t));
  Object.assign(motor.run, o.run || {});
  motor.state = 'playing'; motor.countdownMs = 0;
  if (o.quieto !== false) motor.tick = () => {};
  if (o.quieto !== false) motor.stepHazard = () => {};
  if (o.hacer) new Function('motor', o.hacer)(motor);
  motor.emit();
}

const jugar = (o) => async (p) => {
  await p.locator('.pc-jugar').click();
  await p.waitForTimeout(150);
  await p.mouse.click(5, 5);
  await p.waitForSelector('.canvas-frame canvas');
  await p.waitForTimeout(300);
  await p.evaluate(preparar, o);
  await p.waitForTimeout(o.espera ?? 350);
};
const hoja = (nombre) => async (p) => {
  await p.getByRole('button', { name: nombre }).first().click();
  await p.waitForTimeout(500);
};

const ESCENAS = {
  'campamento': async (p) => p.waitForTimeout(900),
  'tienda': async (p) => { await hoja('Tienda')(p); },
  'pradera-1': jugar({ nivel: 1, largo: 8, manzanas: true }),
  'pradera-4': jugar({ nivel: 4, largo: 18, derrumbe: 4, manzanas: true }),
  'cueva-6': jugar({ nivel: 6, largo: 24, derrumbe: 3, manzanas: true }),
  'cueva-8': jugar({ nivel: 8, largo: 30, derrumbe: 5, temporales: true }),
  'cueva-10': jugar({ nivel: 10, largo: 40, derrumbe: 7 }),
  'salida': jugar({ nivel: 2, largo: 24, hacer: 'motor.levelState.exitUnlocked = true' }),
  'carta': jugar({ nivel: 3, largo: 12, hacer: "motor.applyCard('escamas'); motor.applyCard('radar'); motor.openOffer()" }),
  'pausa': jugar({ nivel: 3, largo: 12, hacer: 'motor.pause()' }),
  'descanso': jugar({ nivel: 5, hacer: 'motor.run.coins = 260; motor.loadRestRoom()' }),
  'resultados': jugar({ nivel: 4, hacer: "motor.run.coins = 320; motor.run.breakdown.apples = 210; motor.run.breakdown.levels = 110; motor.run.applesEaten = 31; motor.run.cleared = 3; motor.finish(false, 'wall', 'cuerpo')", espera: 1200 }),
  ...(await import('./escenas-extra.mjs').then((m) => m.escenas({ jugar, hoja })).catch(() => ({}))),
};

const { chromium } = buscarPlaywright();
// El Chromium de Playwright o, si no está descargado, el Chrome del equipo.
const navegador = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
let fallos = 0;

async function abrir(perfil, guardado = GUARDADO) {
  const contexto = await navegador.newContext(perfil);
  await contexto.addInitScript((g) => {
    localStorage.setItem('snake_evolution_guia_gestos_v1', '1');
    if (!localStorage.getItem('snake_evolution_save_v1')) localStorage.setItem('snake_evolution_save_v1', JSON.stringify(g));
  }, guardado);
  const p = await contexto.newPage();
  p.on('pageerror', (e) => { fallos += 1; console.log('  ERROR en la página:', e.message); });
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) { fallos += 1; console.log('  consola:', m.text()); } });
  await p.goto(URL_JUEGO);
  await p.waitForSelector('.pc-jugar');
  await p.evaluate(() => document.fonts.ready);
  return { p, contexto };
}

for (const [medida, perfil] of Object.entries({ movil: MOVIL, pequeno: PEQUENO, tumbado: TUMBADO, pc: PC })) {
  for (const [nombre, escena] of Object.entries(ESCENAS)) {
    const id = `${nombre}--${medida}`;
    if (filtro ? !new RegExp(filtro).test(id) : medida === 'pequeno' || medida === 'tumbado') continue;
    const { p, contexto } = await abrir(perfil);
    try {
      await escena(p);
      await p.screenshot({ path: path.join(carpeta, `${id}.png`) });
      console.log(id);
    } catch (e) { fallos += 1; console.log(`  FALLO en ${id}: ${e.message.split('\n')[0]}`); }
    await contexto.close();
  }
}

if (medir) {
  for (const [nombre, o] of [
    ['pradera tranquila', { nivel: 1, largo: 8 }],
    ['cueva cargada', { nivel: 8, largo: 45, derrumbe: 9, temporales: true, manzanas: true }],
  ]) {
    const { p, contexto } = await abrir(MOVIL);
    await jugar(o)(p);
    const cdp = await contexto.newCDPSession(p);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
    const r = await p.evaluate(async () => {
      const m = window.motor;
      const t = [];
      for (let i = 0; i < 300; i += 1) {
        const a = performance.now();
        m.time += 16; m.draw();
        t.push(performance.now() - a);
        if (i % 20 === 0) await new Promise((s) => setTimeout(s, 0));
      }
      t.sort((a, b) => a - b);
      const cuadros = [];
      await new Promise((fin) => {
        let antes = 0;
        const paso = (ahora) => {
          if (antes) cuadros.push(ahora - antes);
          antes = ahora;
          if (cuadros.length < 180) requestAnimationFrame(paso); else fin();
        };
        requestAnimationFrame(paso);
      });
      cuadros.sort((a, b) => a - b);
      const pc = (v, q) => Number(v[Math.floor(v.length * q)].toFixed(2));
      return { dibujoMediana: pc(t, 0.5), dibujoP95: pc(t, 0.95), cuadroMediana: pc(cuadros, 0.5), cuadroP95: pc(cuadros, 0.95) };
    });
    console.log(`medida · ${nombre} (CPU ×6 más lenta, ms):`, JSON.stringify(r));
    await contexto.close();
  }
}
await navegador.close();
console.log(fallos ? `Terminado con ${fallos} errores.` : 'Sin errores.');
process.exitCode = fallos ? 1 : 0;
