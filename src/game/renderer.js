// Renderizador Canvas 2D del tablero.
//
// Solo dibuja. Toda la información sale del motor (engine.levelState, engine.time,
// engine.view…) y nada de lo que se pinta modifica el estado del juego.
//
// Cómo funciona:
// 1. El arte vive en dibujo/ (escenario, objetos, serpiente). Cada pieza se pinta
//    UNA vez y se guarda (dibujo/lienzo.js).
// 2. El tablero se compone en un búfer de 16 píxeles por casilla y se amplía por un
//    número ENTERO: todos los píxeles miden lo mismo. El navegador ajusta después
//    ese lienzo al hueco de la pantalla (engine.resize).
// 3. Los textos (números flotantes y precios) se escriben encima, ya ampliado.

import { ASPECTO_INICIAL } from './aspectos';
import { biomaDe } from './biomas';
import { ICONOS_JUEGO, PALETA_JUEGO } from '@/components/ui/iconosJuego';
import { calentarEscenario, dibujarCaido, dibujarEscena, dibujarGrieta, dibujarObjeto, duracion } from './dibujo/escenario';
import { T, deTexto, halo, nuevoLienzo } from './dibujo/lienzo';
import { patrulla } from './dibujo/criaturas';
import { dibujarSerpiente } from './dibujo/serpiente';

const PELIGRO = '#e4513a';
const VIOLETA = '#b48cff';

// Halo de la manzana según su multiplicador por distancia al derrumbe.
const HALO = { 0.5: 0.3, 1: 0.55, 2: 1, 3: 1.4 };

const FLOAT_STYLE = {
  coin: { color: '#f1e4c3', scale: 0.6 },
  gold: { color: '#ffcb62', scale: 0.7 },
  'coin-warm': { color: '#f09a34', scale: 0.76 },
  'coin-hot': { color: '#ffedb0', scale: 0.9 },
  shield: { color: '#7fc4cf', scale: 0.65 },
};

/** Icono pixel de la interfaz, para dibujarlo en el tablero. */
const spriteIcono = (nombre) => deTexto(`icono:${nombre}`, ICONOS_JUEGO[nombre], PALETA_JUEGO, T / ICONOS_JUEGO[nombre].length);

// Búfer del tablero: un único lienzo reutilizado entre fotogramas.
let buffer = null;

function getBuffer(w, h) {
  if (!buffer) {
    buffer = nuevoLienzo(w, h);
    buffer.ctx = buffer.getContext('2d');
  }
  if (buffer.width !== w || buffer.height !== h) {
    buffer.width = w;
    buffer.height = h;
  }
  return buffer;
}

/** Anillo de píxeles alrededor de la cabeza: escudo e invulnerabilidad. */
function anillo(b, cx, cy, r, color, alpha) {
  const m = Math.round(r * 0.55);
  b.globalAlpha = alpha;
  b.fillStyle = color;
  b.fillRect(cx - m, cy - r, m * 2, 2);
  b.fillRect(cx - m, cy + r - 2, m * 2, 2);
  b.fillRect(cx - r, cy - m, 2, m * 2);
  b.fillRect(cx + r - 2, cy - m, 2, m * 2);
  const d = r - m - 2;
  for (let k = 0; k < d; k += 1) {
    [[-r + 1 + k, -m - 1 - k], [r - 3 - k, -m - 1 - k], [-r + 1 + k, m - 1 + k], [r - 3 - k, m - 1 + k]].forEach(([x, y]) => {
      b.fillRect(cx + x, cy + y, 2, 2);
    });
  }
  b.globalAlpha = 1;
}

// ---------------------------------------------------------------- peligro
function hazardBand(L, h, i) {
  if (h.dir === 'up') return { x: 0, y: (L.rows - 1 - i) * T, w: L.cols * T, h: T };
  if (h.dir === 'down') return { x: 0, y: i * T, w: L.cols * T, h: T };
  if (h.dir === 'left') return { x: (L.cols - 1 - i) * T, y: 0, w: T, h: L.rows * T };
  return { x: i * T, y: 0, w: T, h: L.rows * T };
}

function drawHazard(b, engine, bioma) {
  const L = engine.levelState;
  const h = L.hazard;
  if (!h || L.rest) return;
  const time = engine.time;
  const enFilas = h.dir === 'up' || h.dir === 'down';
  const largo = enFilas ? L.cols : L.rows;
  const total = enFilas ? L.rows : L.cols;
  // Franja de `g` píxeles en el lado por el que avanza.
  const frente = (r, g) => {
    if (h.dir === 'up') b.fillRect(r.x, r.y, r.w, g);
    else if (h.dir === 'down') b.fillRect(r.x, r.y + r.h - g, r.w, g);
    else if (h.dir === 'left') b.fillRect(r.x, r.y, g, r.h);
    else b.fillRect(r.x + r.w - g, r.y, g, r.h);
  };

  const quieto = engine.options.reducirMovimiento;
  dibujarCaido(b, L, bioma, quieto ? 0 : time);

  // La próxima fila en caer está siempre marcada; al acercarse la hora se agrieta
  // más, se enrojece y late.
  if (h.covered < total) {
    const aviso = engine.hazardWarnRatio();
    const r = hazardBand(L, h, h.covered);
    const nivel = aviso > 0.5 ? 2 : aviso > 0 ? 1 : 0;
    for (let j = 0; j < largo; j += 1) dibujarGrieta(b, bioma, nivel, j * 3 + h.covered, r.x + (enFilas ? j * T : 0), r.y + (enFilas ? 0 : j * T));
    b.fillStyle = PELIGRO;
    if (aviso > 0) {
      const late = Math.sin(time / 90) > 0 ? 1 : 0.6;
      b.globalAlpha = (0.2 + 0.4 * aviso) * late;
      b.fillRect(r.x, r.y, r.w, r.h);
    }
    b.globalAlpha = aviso > 0 ? 1 : 0.6;
    frente(r, 2);
    b.globalAlpha = 1;
  }
}

// Cartógrafo: las tres filas siguientes, con grietas cada vez más tenues.
function drawForecast(b, engine, bioma) {
  const L = engine.levelState;
  const h = L.hazard;
  if (!engine.cartografo || !h || L.rest) return;
  const enFilas = h.dir === 'up' || h.dir === 'down';
  const total = enFilas ? L.rows : L.cols;
  for (let k = 1; k <= 3 && h.covered + k < total; k += 1) {
    const r = hazardBand(L, h, h.covered + k);
    b.fillStyle = PELIGRO;
    b.globalAlpha = 0.16 - k * 0.035;
    b.fillRect(r.x, r.y, r.w, r.h);
    b.globalAlpha = 0.6 - k * 0.12;
    for (let j = 0; j < (enFilas ? L.cols : L.rows); j += 1) {
      dibujarGrieta(b, bioma, 0, j + k, r.x + (enFilas ? j * T : 0), r.y + (enFilas ? 0 : j * T));
    }
    b.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- obstáculos
function drawTemps(b, L, time) {
  L.temps.forEach((t) => {
    if (t.state !== 'solid' && t.state !== 'warn') return;
    t.cells.forEach((c) => dibujarObjeto(b, t.state === 'solid' ? 'caja' : 'caja_aviso', c.x * T, c.y * T, time));
  });
}

function drawMovers(b, L, time) {
  const mover = patrulla();
  L.movers.forEach((m) => {
    const c = m.path[m.idx];
    const pulse = 0.5 + 0.2 * Math.sin(time / 180);
    halo(b, c.x * T + 8, c.y * T + 8, 14, PELIGRO, pulse);
    b.drawImage(mover, c.x * T, c.y * T);
  });
}

function drawSweep(b, L, time) {
  const s = L.sweep;
  if (!s) return;
  if (s.x < 0) {
    b.fillStyle = PELIGRO;
    b.globalAlpha = 0.3 + 0.3 * Math.sin(time / 200);
    b.fillRect(0, 0, 3, L.rows * T);
    b.globalAlpha = 1;
    return;
  }
  for (let y = 0; y < L.rows; y += 1) {
    const inGap = y >= s.gapY && y < s.gapY + s.gapLen;
    if (inGap) continue;
    dibujarObjeto(b, 'rodillo', s.x * T, y * T, time);
  }
}

// ---------------------------------------------------------------- salida
const aperturas = new WeakMap(); // cuándo se abrió la trampilla de cada nivel

function drawExit(b, L, time) {
  const px = L.exit.x * T;
  const py = L.exit.y * T;
  if (!L.exitUnlocked) {
    halo(b, px + 8, py + 8, 13, VIOLETA, 0.35);
    dibujarObjeto(b, 'trampilla_cerrada', px, py);
    return;
  }
  if (!aperturas.has(L)) aperturas.set(L, L.rest || !time ? -Infinity : time); // sin tiempo = movimiento reducido
  const desde = aperturas.get(L);
  halo(b, px + 8, py + 8, 28, VIOLETA, 0.6 + Math.abs(Math.sin(time / 320)) * 0.4);
  if (time - desde < duracion('trampilla_abriendo')) dibujarObjeto(b, 'trampilla_abriendo', px, py, time, desde);
  else dibujarObjeto(b, 'trampilla_abierta', px, py, time);
  // Luz que sube: se ve desde lejos aunque el tablero esté lleno.
  for (let i = 0; i < 4; i += 1) {
    const s = (time / 900 + i / 4) % 1;
    b.globalAlpha = 1 - s;
    b.fillStyle = i % 2 ? '#efe4ff' : VIOLETA;
    b.fillRect(px + 3 + ((i * 5) % 10), Math.round(py + 8 - s * 18), 2, 2);
  }
  b.globalAlpha = 1;
}

// ---------------------------------------------------------------- manzanas
// Normal: manzana roja. Dorada: manzana con brillo. Cristal: gema clara.
// El halo crece con el multiplicador por cercanía al derrumbe.
const MANZANAS = {
  normal: ['manzana', '#e4774a'],
  gold: ['manzana_dorada', '#ffc857'],
  crystal: ['cristal', '#5ad1e6'],
};

function drawApples(b, engine, time) {
  const L = engine.levelState;
  L.apples.forEach((a, i) => {
    const px = a.x * T;
    const py = a.y * T;
    const mult = engine.appleDistanceMult(a.x, a.y);
    const special = a.type !== 'normal';
    const bob = Math.round(Math.sin(time / 260 + i) * 1.4);
    const [nombre, tinte] = MANZANAS[a.type] || MANZANAS.normal;

    halo(b, px + 8, py + 8, 10 + Math.round((HALO[mult] || 0.55) * 7), tinte, special ? 0.75 : 0.5);
    b.fillStyle = 'rgba(0, 0, 0, 0.4)';
    b.fillRect(px + 3 + (bob < 0 ? 1 : 0), py + 14, 10 - (bob < 0 ? 2 : 0), 2);
    dibujarObjeto(b, nombre, px, py - 1 + bob, time + i * 90);

    // Esquinas que enmarcan la manzana donde vale más.
    if (mult >= 2) {
      b.fillStyle = mult >= 3 ? '#ffe08a' : '#ff9a7a';
      [[0, 0, 1, 1], [15, 0, -1, 1], [0, 15, 1, -1], [15, 15, -1, -1]].forEach(([x, y, sx, sy]) => {
        b.fillRect(px + Math.min(x, x + sx * 3), py + y, 4, 1);
        b.fillRect(px + x, py + Math.min(y, y + sy * 3), 1, 4);
      });
    }

    // Tiempo que le queda a las manzanas especiales.
    if (special && a.ttl !== Infinity && a.maxTtl) {
      const ratio = Math.max(0, a.ttl / a.maxTtl);
      b.fillStyle = '#0c1113';
      b.fillRect(px + 1, py + 15, T - 2, 3);
      b.fillStyle = tinte;
      b.fillRect(px + 2, py + 16, Math.round((T - 4) * ratio), 1);
    }
  });
}

// ---------------------------------------------------------------- serpiente
// Deslizamiento fluido: la lógica avanza por ticks enteros, así que las colisiones
// y el margen de gracia no cambian en nada.
function slideProgress(engine) {
  const dur = 1000 / Math.max(1, engine.tps());
  const elapsed = engine.time - (engine.lastTickAt || 0);
  if (!Number.isFinite(dur) || dur <= 0) return 1;
  return Math.max(0, Math.min(1, elapsed / dur));
}

/** Gesto de la cabeza: abre la boca ante la comida, parpadea y saca la lengua. */
function gestoDe(engine, quieto) {
  const L = engine.levelState;
  if (engine.state === 'dying') return { gesto: 'muerta' };
  const h = L.snake[0];
  const comida = L.apples.some((a) => {
    const dx = a.x - h.x;
    const dy = a.y - h.y;
    const delante = dx * L.dir.x + dy * L.dir.y;
    return delante > 0 && delante <= 2 && Math.abs(dx * L.dir.y) + Math.abs(dy * L.dir.x) === 0;
  });
  if (comida) return { gesto: 'boca' };
  if (quieto) return {};
  if (engine.time % 3700 < 130) return { gesto: 'parpadeo' };
  const s = engine.time % 2300;
  return { lengua: s < 360 ? [2, 5, 6, 5, 6, 3][Math.floor(s / 60)] : 0 };
}

function drawSnake(b, engine) {
  const L = engine.levelState;
  const time = engine.time;
  const quieto = engine.options.reducirMovimiento;
  if (L.effects.impulso > 0) {
    const h = L.snake[0];
    halo(b, h.x * T + 8, h.y * T + 8, 22, '#ffcb62', 0.8);
  }
  const { cabeza } = dibujarSerpiente(b, L, slideProgress(engine), {
    aspecto: engine.options.aspecto || ASPECTO_INICIAL,
    destello: L.shieldFlash > 0,
    ...gestoDe(engine, quieto),
  });
  const cx = Math.round(cabeza.x);
  const cy = Math.round(cabeza.y);
  if (engine.run.shieldUses > 0) anillo(b, cx, cy, 14, '#7fc4cf', 0.55 + (quieto ? 0.2 : Math.abs(Math.sin(time / 260)) * 0.35));
  if (L.invuln > 0) anillo(b, cx, cy, 16 + (quieto ? 0 : Math.round(Math.sin(time / 90))), '#e6faff', 0.9);
}

// ---------------------------------------------------------------- ayudas
// Radar: ruta más corta dibujada en el suelo (recalculada cada tick).
function drawRadar(b, engine, time) {
  const L = engine.levelState;
  const radar = L.radar;
  if (!radar) return;

  const paint = (path, color) => {
    if (!path || !path.length) return;
    b.fillStyle = color;
    path.forEach((c, i) => {
      const t = 1 - i / Math.max(1, path.length);
      b.globalAlpha = 0.18 + 0.5 * t;
      b.fillRect(c.x * T + 6, c.y * T + 6, 4, 4);
    });
    b.globalAlpha = 1;
  };

  paint(radar.apple, '#5ad1e6');
  paint(radar.main, radar.toExit ? '#4ad66d' : '#ffc857');

  if (radar.glow) {
    const pulse = 0.45 + 0.35 * Math.sin(time / 260);
    b.globalAlpha = Math.min(1, pulse + 0.2);
    b.setLineDash([2, 2]);
    b.strokeStyle = '#ffc857';
    b.lineWidth = 1;
    b.strokeRect(L.exit.x * T + 1.5, L.exit.y * T + 1.5, T - 3, T - 3);
    b.setLineDash([]);
    b.globalAlpha = 1;
  }
}

// Sala de descanso: casillas con objetos (el nombre y el precio van encima).
function drawRestItems(b, engine) {
  const L = engine.levelState;
  if (!L.rest) return;
  const coins = engine.run.coins;

  L.items.forEach((it) => {
    const px = it.x * T;
    const py = it.y * T;
    const affordable = !it.bought && coins >= it.price;

    b.globalAlpha = it.bought ? 0.25 : 1;
    b.fillStyle = it.bought ? '#1c2427' : affordable ? '#1d3320' : '#2e2013';
    b.fillRect(px + 1, py + 1, T - 2, T - 2);
    b.strokeStyle = it.bought ? '#3d4a4d' : affordable ? '#4ad66d' : '#c8892b';
    b.lineWidth = 2;
    b.strokeRect(px + 1, py + 1, T - 2, T - 2);
    b.drawImage(spriteIcono(`descanso-${it.id}`), px, py);
    b.globalAlpha = 1;
  });
}

// Casilla del choque resaltada mientras dura la pausa de muerte.
function drawDeath(b, engine) {
  const d = engine.deathCell;
  const L = engine.levelState;
  if (!d) return;
  const x = Math.min(L.cols - 1, Math.max(0, d.x));
  const y = Math.min(L.rows - 1, Math.max(0, d.y));
  const blink = 0.35 + 0.65 * Math.abs(Math.sin(engine.time / 60));
  b.fillStyle = '#e4572e';
  b.globalAlpha = 0.3 + 0.4 * blink;
  b.fillRect(x * T, y * T, T, T);
  b.globalAlpha = Math.min(1, 0.6 + 0.4 * blink);
  b.strokeStyle = '#ff5a1f';
  b.lineWidth = 2;
  b.strokeRect(x * T + 1, y * T + 1, T - 2, T - 2);
  b.globalAlpha = 1;
}

// ---------------------------------------------------------------- textos
// Se escriben sobre el lienzo real (no sobre el búfer) para que se lean nítidos.
const LETRA = '"Jersey 10", ui-sans-serif, system-ui, sans-serif';

function hardText(ctx, text, x, y, color) {
  ctx.fillStyle = '#000';
  ctx.fillText(text, x + 1, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawFloats(ctx, L, cell) {
  L.floats.forEach((f) => {
    const style = FLOAT_STYLE[f.kind] || FLOAT_STYLE.coin;
    const progress = 1 - f.ttl / f.max;
    const cx = (f.x + 0.5) * cell;
    const cy = Math.round((f.y + 0.2 - progress * 0.8) * cell);
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - progress);
    ctx.font = `${Math.max(15, Math.round(cell * style.scale))}px ${LETRA}`;
    ctx.textAlign = 'center';
    hardText(ctx, f.text, Math.round(cx), cy, style.color);
    ctx.restore();
  });
}

function drawRestLabels(ctx, engine, cell) {
  const L = engine.levelState;
  if (!L.rest) return;
  const coins = engine.run.coins;

  L.items.forEach((it) => {
    if (it.bought) return;
    const px = it.x * cell;
    const py = it.y * cell;
    const affordable = coins >= it.price;
    ctx.save();
    ctx.textAlign = 'center';
    // Nombre encima de la casilla y precio debajo: el icono queda a la vista.
    ctx.font = `${Math.max(16, Math.round(cell * 0.72))}px ${LETRA}`;
    hardText(ctx, it.name, Math.round(px + cell / 2), Math.round(py - cell * 0.25), '#f6e7c1');
    hardText(
      ctx,
      `${it.price}`,
      Math.round(px + cell / 2),
      Math.round(py + cell * 1.6),
      affordable ? '#4ad66d' : '#ffc857',
    );
    ctx.restore();
  });
}

// ---------------------------------------------------------------- fotograma
export function draw(engine) {
  const L = engine.levelState;
  const { size, dpr } = engine.view;
  const ctx = engine.ctx;
  if (!L || !ctx) return;

  const bioma = biomaDe(L.n, L.rest);
  const buf = getBuffer(L.cols * T, L.rows * T);
  const b = buf.ctx;
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.imageSmoothingEnabled = false;
  b.globalAlpha = 1;

  // Movimiento reducido: los adornos se quedan quietos.
  const adorno = engine.options.reducirMovimiento ? 0 : engine.time;
  if (engine.state === 'countdown') calentarEscenario(bioma);
  const eje = L.hazard && (L.hazard.dir === 'up' || L.hazard.dir === 'down') ? L.rows : L.cols;
  const calor = L.hazard && !L.rest ? Math.min(1, L.hazard.covered / Math.max(1, eje)) : 0;
  // Sin desplazamientos: la cuadrícula dibujada coincide con la lógica.
  dibujarEscena(b, L, bioma, calor, adorno);
  drawRestItems(b, engine);
  drawExit(b, L, adorno);
  drawTemps(b, L, engine.time);
  drawSweep(b, L, engine.time);
  drawHazard(b, engine, bioma);
  drawForecast(b, engine, bioma);
  drawMovers(b, L, engine.time);
  drawRadar(b, engine, adorno);
  drawApples(b, engine, adorno);
  if (engine.state !== 'transition') drawSnake(b, engine);
  drawDeath(b, engine);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(buf, 0, 0, engine.canvas.width, engine.canvas.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cell = size / L.cols;
  drawRestLabels(ctx, engine, cell);
  drawFloats(ctx, L, cell);
}
