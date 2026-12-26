// Capturas y medidas del juego real en un navegador.
//
//   npm run dev -- --port 5199          (en otra terminal)
//   npm run capturar -- <carpeta> [filtro] [--medir] [--tiras]
//
// --tiras: los efectos fotograma a fotograma, en una imagen por momento (el reloj
// del motor se mueve a mano, así que siempre salen los mismos instantes).
//
// Necesita Playwright, que no es dependencia del proyecto: se busca en el proyecto,
// en la instalación global y en @playwright/cli. Con --medir mide además cuánto
// cuesta dibujar un fotograma, con la CPU frenada para imitar un teléfono modesto
// (orienta y compara versiones; no sustituye a un teléfono de verdad).
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const URL_JUEGO = process.env.URL_JUEGO || 'http://localhost:5199/';
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const tiras = process.argv.includes('--tiras');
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
  linajes: { dorado: 1 }, jefes: { hondon: { veces: 1, mejorMs: 64000, sinGolpes: 0, seguidos: 1 } },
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
  motor.run.cards = {}; motor.run.shieldUses = 0; motor.run.activeOrder = []; // el amuleto da una carta al azar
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
  if (o.hasta) await p.waitForSelector(o.hasta, { state: 'attached' });
  await p.waitForTimeout(o.espera ?? 350);
};
const hoja = (nombre) => async (p) => {
  await p.getByRole('button', { name: nombre }).first().click();
  await p.waitForTimeout(500);
};

// Cambia el guardado de prueba y vuelve a entrar.
async function conGuardado(p, cambiar) {
  await p.evaluate((texto) => {
    const g = JSON.parse(localStorage.getItem('snake_evolution_save_v1'));
    new Function('g', `(${texto})(g)`)(g);
    localStorage.setItem('snake_evolution_save_v1', JSON.stringify(g));
  }, cambiar.toString());
  await p.reload();
  await p.waitForSelector('.pc-jugar');
  await p.waitForTimeout(500);
}

// Monta el encuentro; `montar` coloca a Hondón (j) y a la serpiente (L.snake).
const hondon = (montar) => `
  motor.loadEncuentro(); const L = motor.levelState; const j = L.jefe;
  const pasar = (n) => { for (let i = 0; i < n; i += 1) { L.tick += 1; motor.constructor.prototype.tick.call(motor); } };
  motor.state = 'playing'; motor.countdownMs = 0; L.apples = [{ x: 9, y: 4, type: 'normal' }, { x: 3, y: 15, type: 'normal' }];
  ${montar};
  L.prevSnake = L.snake.map((s) => ({ ...s })); L.jefeAntes = { x: j.x, y: j.y };`;

const ESCENAS = {
  'campamento': async (p) => p.waitForTimeout(900),
  'tienda': async (p) => { await hoja('Tienda')(p); },
  'hitos': hoja('Hitos'),
  'cobro': async (p) => { await hoja('Hitos')(p); await p.getByRole('button', { name: 'Cobrar', exact: true }).click(); await p.waitForTimeout(90); },
  'vestidor': hoja('Aspectos'),
  'arbol': hoja('Árbol'),
  'retos': hoja('Retos'),
  'brasas': async (p) => {
    await conGuardado(p, (g) => { g.estadisticas.victorias = 2; g.maxLevel = 10; g.brasas = { superada: 1, puesta: 2 }; });
    await p.screenshot({ path: path.join(carpeta, `brasas-campamento--${p.viewportSize().width}.png`) });
    await hoja('Retos')(p);
  },
  'obras': async (p) => {
    await conGuardado(p, (g) => { g.maxLevel = 10; g.estadisticas.victorias = 1; });
    await hoja('Tienda')(p);
    await p.getByRole('button', { name: /Obras del campamento/ }).click();
    await p.waitForTimeout(400);
  },
  'obras-todo': async (p) => {
    await conGuardado(p, (g) => {
      g.maxLevel = 10; g.estadisticas.victorias = 1;
      const puestas = { tesoro: 'tesoro3', columnas: 'columnas2', fuego: 'jade', cielo: 'aurora', faroles: 'faroles', vecino: 'topillo', telas: 'telaNoche' };
      g.obras = { hechas: ['tesoro1', 'tesoro2', 'columnas1', ...Object.values(puestas)], puestas };
    });
    await p.waitForTimeout(6200); // el topillo ya se ha asomado
  },
  'pradera-1': jugar({ nivel: 1, largo: 8, manzanas: true }),
  'pradera-4': jugar({ nivel: 4, largo: 18, derrumbe: 4, manzanas: true }),
  'cueva-6': jugar({ nivel: 6, largo: 24, derrumbe: 3, manzanas: true }),
  'cueva-8': jugar({ nivel: 8, largo: 30, derrumbe: 5, temporales: true }),
  'cueva-10': jugar({ nivel: 10, largo: 40, derrumbe: 7 }),
  'salida': jugar({ nivel: 2, largo: 24, hacer: 'motor.levelState.exitUnlocked = true' }),
  'carta': jugar({ nivel: 3, largo: 12, hacer: "motor.applyCard('escamas'); motor.applyCard('radar'); motor.openOffer()" }),
  'carta-5': jugar({ nivel: 7, largo: 20, hacer: "['escamas', 'banquete', 'freno'].forEach((c) => motor.applyCard(c)); motor.offerSize = () => 5; motor.openOffer()", espera: 1100 }),
  'llegada': jugar({ nivel: 2, largo: 14, hacer: 'const L = motor.levelState; L.exitUnlocked = true; L.exit = { ...L.snake[0] }; motor.completeLevel()', hasta: '.llegada', espera: 850 }),
  'pausa': jugar({ nivel: 3, largo: 12, hacer: 'motor.pause()' }),
  'pausa-cartas': jugar({ nivel: 3, largo: 12, hacer: "['escudo', 'paso', 'banquete', 'escamas', 'codicia'].forEach((c) => motor.applyCard(c)); motor.applyCard('escudo'); motor.pause()" }),
  'descanso': jugar({ nivel: 5, hacer: 'motor.run.coins = 260; motor.loadRestRoom()' }),
  'hondon-aviso': jugar({ nivel: 5, hacer: hondon("Object.assign(j, { x: 5, y: 9, estado: 'escuchar', t: 6, dura: 36, vida: 3 }); L.snake = Array.from({ length: 14 }, (_, i) => ({ x: 13 + Math.min(i, 4), y: 9 + Math.max(0, i - 4) })); L.dir = { x: -1, y: 0 }; pasar(1); while (j.t < 10) j.t += 1") }),
  'hondon-mareado': jugar({ nivel: 5, hacer: hondon("Object.assign(j, { x: 16, y: 10, mira: { x: 1, y: 0 }, estado: 'aturdido', t: 12, dura: 38, vida: 2, tipo: 'hondo' }); L.snake = [[18, 7], [17, 7], [16, 7], [15, 7], [14, 7], [13, 7], [13, 8], [13, 9], [13, 10], [13, 11], [13, 12], [13, 13], [14, 13], [15, 13], [16, 13], [17, 13]].map(([x, y]) => ({ x, y }))") }),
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
    if (tiras) continue;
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

// Cada momento: escena, lo que ocurre en 0 ms y los instantes que se fotografían.
const MOMENTOS = {
  manzana: [{ nivel: 1, largo: 8 }, "const h = L.snake[0]; motor.run.combo = 4; motor.run.comboTimer = 20; const n = { x: h.x + L.dir.x, y: h.y + L.dir.y }; L.apples = [{ ...n, type: 'normal', ttl: Infinity }]; motor.constructor.prototype.tick.call(motor)", [0, 40, 80, 140, 220, 320, 450, 700]],
  oro: [{ nivel: 4, largo: 18 }, "const h = L.snake[0]; const n = { x: h.x + L.dir.x, y: h.y + L.dir.y }; L.apples = [{ ...n, type: 'gold', ttl: 40, maxTtl: 80 }]; motor.constructor.prototype.tick.call(motor)", [0, 40, 80, 140, 220, 320, 450, 700]],
  salida: [{ nivel: 3, largo: 14 }, 'L.exitUnlocked = true; motor.avisar("salida-abierta", { x: L.exit.x, y: L.exit.y, desde: { ...L.snake[0] } })', [0, 120, 240, 360, 480, 640, 800, 1100]],
  piedras: [{ nivel: 4, largo: 14, derrumbe: 3 }, 'motor.advanceHazard()', [0, 40, 90, 140, 200, 260, 340, 450]],
  lava: [{ nivel: 10, largo: 14, derrumbe: 3 }, 'motor.advanceHazard()', [0, 40, 90, 140, 200, 260, 340, 450]],
  puntal: [{ nivel: 4, largo: 14, derrumbe: 3 }, "motor.run.cards.puntal = 1; motor.run.activeOrder = ['puntal']; motor.activate(0)", [0, 60, 120, 180, 240, 320, 450, 700]],
  escudo: [{ nivel: 6, largo: 14 }, 'motor.run.shieldUses = 1; motor.resolveCollision({ nx: L.snake[0].x + L.dir.x, ny: L.snake[0].y + L.dir.y })', [0, 40, 90, 160, 240, 340, 450, 700]],
  muda: [{ nivel: 8, largo: 24 }, "motor.run.cards.muda = 1; L.uses.muda = 1; motor.run.activeOrder = ['muda']; motor.activate(0)", [0, 60, 120, 200, 280, 360, 450, 600]],
  muerte: [{ nivel: 6, largo: 18 }, "motor.run.lastCollision = { nx: L.snake[0].x + L.dir.x, ny: L.snake[0].y + L.dir.y, kind: 'muro' }; motor.finish(false, 'wall', 'muro')", [0, 60, 100, 160, 240, 340, 460, 600]],
  embestida: [{ nivel: 5, hacer: hondon("Object.assign(j, { x: 4, y: 9, estado: 'escuchar', t: 6, dura: 36 }); L.snake = Array.from({ length: 9 }, (_, i) => ({ x: 17, y: 11 + i })); L.dir = { x: 0, y: -1 }; pasar(1); j.t = j.dura - 5"), quieto: false }, '', [50, 400, 700, 800, 900, 1000, 1100, 1250]],
  cerco: [{ nivel: 5, hacer: hondon("Object.assign(j, { x: 18, y: 10, mira: { x: 1, y: 0 }, estado: 'aturdido', t: 8, dura: 38, vida: 1, tipo: 'raso' }); L.snake = [[17, 12], [16, 12], [16, 11], [16, 10], [16, 9], [16, 8], [17, 8], [18, 8], [19, 8], [19, 7], [19, 6], [19, 5]].map(([x, y]) => ({ x, y })); L.dir = { x: 1, y: 0 }"), quieto: false }, '', [50, 250, 450, 900, 1300, 1700, 2100, 2600]],
  golpe: [{ nivel: 5, hacer: hondon("Object.assign(j, { x: 9, y: 10, mira: { x: 1, y: 0 }, estado: 'embestir', t: 0, dura: 30, tipo: 'raso' }); L.snake = Array.from({ length: 14 }, (_, i) => ({ x: 12, y: 9 - Math.min(i, 6) })).map((s, i) => (i > 6 ? { x: 12 + i - 6, y: 3 } : s)); L.dir = { x: 0, y: 1 }") }, "const piel = L.snake.splice(-5); motor.avisar(\"cola-perdida\", { ...L.snake[0], piel }); motor.avisar(\"jefe-acierto\", { x: L.jefe.x, y: L.jefe.y }); L.jefe.estado = \"acierto\"; L.jefe.dura = 10", [0, 60, 120, 200, 300, 400, 550, 800]],
  linaje: [{ nivel: 6, largo: 22 }, "motor.run.cards = { radar: 1, freno: 1 }; const s = L.snake[0]; motor.avisar('carta-elegida', { ...s, id: 'salto', familia: 'Movilidad', rareza: 'comun', nivel: 1 }); motor.avisar('linaje-despierta', { ...s, id: 'viento', rango: 1 })", [0, 150, 300, 450, 600, 750, 950, 1150]],
  plenitud: [{ nivel: 4, largo: 26 }, "const s = L.snake[0]; motor.avisar('linaje-despierta', { ...s, id: 'dorado', rango: 2 })", [0, 150, 300, 450, 600, 750, 950, 1150]],
  topillo: [{ nivel: 5, hacer: "const L = motor.levelState; L.grid.forEach((r) => r.fill(0)); L.movers = []; L.temps = []; L.apples = [{ x: 3, y: 3, type: 'normal' }]; L.exit = { x: 18, y: 2 }; L.snake = [[12, 13], [11, 13], [10, 13], [9, 13], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9], [8, 8], [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8], [14, 7], [14, 6]].map(([x, y]) => ({ x, y })); L.prevSnake = L.snake.map((s) => ({ ...s })); L.dir = { x: 0, y: -1 }; Object.assign(L.topillo, { x: 10, y: 11, estado: 'mareado', t: 10, dura: 48, mira: { x: 1, y: 0 }, veces: 1 })", quieto: false }, '', [50, 150, 250, 350, 500, 650, 800, 1000]],
  descenso: [{ nivel: 3, largo: 18 }, 'L.exitUnlocked = true; L.exit = { ...L.snake[0] }; motor.completeLevel()', [0, 100, 200, 300, 400, 520, 660, 760, 860, 1000, 1200, 1400]],
  victoria: [{ nivel: 10, largo: 24 }, 'L.exitUnlocked = true; L.exit = { ...L.snake[0] }; motor.completeLevel()', [0, 200, 400, 560, 660, 800, 1000, 1300]],
};

if (tiras) {
  for (const reducido of [false, true]) {
    for (const [nombre, [o, accion, instantes]] of Object.entries(MOMENTOS)) {
      const id = `tira-${nombre}${reducido ? '-reducido' : ''}`;
      if (filtro && !new RegExp(filtro).test(id)) continue;
      const g = { ...GUARDADO, ajustes: { ...GUARDADO.ajustes, movimiento: reducido ? 'reducido' : 'completo' } };
      const { p, contexto } = await abrir({ viewport: { width: 700, height: 700 }, deviceScaleFactor: 1 }, g);
      await jugar(o)(p);
      const imagen = await p.evaluate(({ accion: hacer, instantes: ms }) => {
        const { motor } = window;
        cancelAnimationFrame(motor.raf);
        window.requestAnimationFrame = () => 0;
        motor.onEnd = () => {};
        let ahora = motor.last;
        new Function('motor', 'L', hacer)(motor, motor.levelState);
        const L = 320;
        const hojaTira = document.createElement('canvas');
        hojaTira.width = L * 4 + 12;
        hojaTira.height = Math.ceil(ms.length / 4) * (L + 4);
        const c = hojaTira.getContext('2d');
        let t = 0;
        ms.forEach((hasta, i) => {
          while (t < hasta) { t += 10; ahora += 10; motor.loop(ahora); }
          motor.draw();
          c.drawImage(motor.canvas, (i % 4) * (L + 4), Math.floor(i / 4) * (L + 4), L, L);
        });
        return hojaTira.toDataURL('image/png').split(',')[1];
      }, { accion, instantes });
      writeFileSync(path.join(carpeta, `${id}.png`), Buffer.from(imagen, 'base64'));
      console.log(id);
      await contexto.close();
    }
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
