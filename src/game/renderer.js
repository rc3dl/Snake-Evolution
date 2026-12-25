// Renderizador Canvas 2D del tablero — estilo pixel-art RPG.
//
// Solo cambia el DIBUJO. Toda la información sale del motor exactamente igual
// que antes (engine.levelState, engine.time, engine.view…) y nada de lo que se
// pinta modifica el estado del juego.
//
// Cómo funciona:
// 1. Todo el arte vive como texto (ART): cada letra es un píxel. Cada sprite
//    se convierte UNA sola vez en una imagen pequeña (caché).
// 2. El tablero se dibuja en un búfer de "píxeles gordos" (16 px por casilla) y
//    después se amplía al tamaño real con el suavizado desactivado. Así los
//    píxeles se ven nítidos en cualquier pantalla.
// 3. Los textos (números flotantes y precios) se escriben encima, ya al tamaño
//    real, para que se lean bien.

import { ASPECTO_INICIAL, coloresDe } from './aspectos';
import { ICONOS_JUEGO, PALETA_JUEGO } from '@/components/ui/iconosJuego';

const T = 16; // píxeles del búfer por casilla

// ---------------------------------------------------------------- paletas
const PALETTE = {
  meadow: {
    bg: '#0e1f15',
    bg2: '#08140d',
    grid: '#183524',
    wallTop: '#7fa86a',
    hazard: '#8a6a3a',
    hazardTop: '#c9a86a',
    accent: '#4ad66d',
    glow: '#8ef0a6',
  },
  cave: {
    bg: '#0f0c22',
    bg2: '#080614',
    grid: '#1d1840',
    wallTop: '#6f5fa8',
    hazard: '#a8461f',
    hazardTop: '#ff8a4a',
    accent: '#9a6bff',
    glow: '#bda6ff',
  },
};

// El nivel se calienta a medida que avanza el derrumbe.
const WARM = {
  meadow: { bg: '#2a140c', bg2: '#1a0a06' },
  cave: { bg: '#2d120b', bg2: '#1a0806' },
};

// Halo de la manzana según su multiplicador por distancia al derrumbe.
const HALO = { 0.5: 0.3, 1: 0.55, 2: 1, 3: 1.4 };

const FLOAT_STYLE = {
  coin: { color: '#f6e7c1', scale: 0.38 },
  gold: { color: '#ffc857', scale: 0.42 },
  'coin-warm': { color: '#ff8f6a', scale: 0.48 },
  'coin-hot': { color: '#ffe08a', scale: 0.58 },
  shield: { color: '#5ad1e6', scale: 0.38 },
};

// ---------------------------------------------------------------- sprites
const ART = {
  head: [
    '........',
    '..SSSSS.',
    '.SssssSS',
    '.SsWWWsS',
    '.SsWbWsS',
    '.SssssSS',
    '..SSSSS.',
    '........',
  ],
  body: [
    '........',
    '..SSSS..',
    '.SSssSS.',
    '.SshhsS.',
    '.SshhsS.',
    '.SSssSS.',
    '..SSSS..',
    '........',
  ],
  tail: [
    '........',
    '........',
    '...SS...',
    '..SssS..',
    '..SssS..',
    '...SS...',
    '........',
    '........',
  ],
  apple: [
    '...gg...',
    '..gg....',
    '.rrrrr..',
    'rrhhrrr.',
    'rhHhrrrR',
    'rrrrrrrR',
    '.rrrrrR.',
    '..rrrr..',
  ],
  crystal: [
    '........',
    '...cc...',
    '..cCCc..',
    '.cCCCCc.',
    'cCCwwCc.',
    '.cCCCCc.',
    '..cCCc..',
    '...cc...',
  ],
  portal: [
    '..pppp..',
    '.pPPPPp.',
    'pPP..PPp',
    'pP.ww.Pp',
    'pP.ww.Pp',
    'pPP..PPp',
    '.pPPPPp.',
    '..pppp..',
  ],
  wall: [
    'WWWWWWWW',
    'wwwwwwww',
    'wwdwwwdw',
    'wwwwwwww',
    'wdwwwdww',
    'wwwwwwww',
    'dddddddd',
    '........',
  ],
  mover: [
    'R.RRRR.R',
    '.RrrrrR.',
    'RrWrrWrR',
    'RrBrrBrR',
    'RrrrrrrR',
    'RrBBBBrR',
    '.RrrrrR.',
    'R.RRRR.R',
  ],
};

const PAL = {
  apple: { g: '#2a7f45', r: '#e4572e', h: '#ff8f6a', H: '#ffd6c2', R: '#8f2b12' },
  appleGold: { g: '#2a7f45', r: '#ffc857', h: '#fff0bf', H: '#ffffff', R: '#b8791b' },
  crystal: { c: '#2a8f9e', C: '#5ad1e6', w: '#eafcff' },
  portal: { p: '#7b4bd8', P: '#c9a4ff', w: '#f6e7c1' },
  wall: { W: '#7a7195', w: '#5a5372', d: '#3a3450' },
  crate: { W: '#d9a55a', w: '#a8702c', d: '#5e3a14' },
  sweep: { W: '#ff8f6a', w: '#b83a1b', d: '#5a1a0a' },
  mover: { R: '#8f2b12', r: '#e4572e', W: '#ffe9d0', B: '#1a0a06' },
};

const FLASH = '#f6e7c1';

// Paleta de cada parte de la serpiente según el aspecto elegido.
function paletaSerpiente(parte, aspecto) {
  const c = coloresDe(aspecto);
  if (parte === 'head') return { S: c.contorno, s: c.cabeza, W: '#ffffff', b: '#0b0819' };
  if (parte === 'body') return { S: c.contorno, s: c.cuerpo, h: c.brillo };
  return { S: c.contorno, s: c.cola };
}

// Qué dibujo y qué paleta usa cada variante.
const SPRITE_SETS = {
  apple: ['apple', PAL.apple],
  appleGold: ['apple', PAL.appleGold],
  crystal: ['crystal', PAL.crystal],
  portal: ['portal', PAL.portal],
  wall: ['wall', PAL.wall],
  crate: ['wall', PAL.crate],
  sweep: ['wall', PAL.sweep],
  mover: ['mover', PAL.mover],
};

const spriteCache = new Map();

function sprite(name) {
  const cached = spriteCache.get(name);
  if (cached) return cached;
  const [artName, palette] = SPRITE_SETS[name];
  return crearSprite(name, ART[artName], palette);
}

// Parte de la serpiente con su aspecto. `destello`: al absorber un golpe, el
// mismo dibujo en un solo color.
function spriteSerpiente(parte, aspecto, destello) {
  const clave = `${parte}:${destello ? 'destello' : aspecto}`;
  const cached = spriteCache.get(clave);
  if (cached) return cached;
  const paleta = paletaSerpiente(parte, aspecto);
  if (destello) Object.keys(paleta).forEach((k) => { paleta[k] = FLASH; });
  return crearSprite(clave, ART[parte], paleta);
}

/** Icono pixel de la interfaz, para dibujarlo en el tablero. */
function spriteIcono(nombre) {
  const clave = `icono:${nombre}`;
  return spriteCache.get(clave) || crearSprite(clave, ICONOS_JUEGO[nombre], PALETA_JUEGO);
}

function crearSprite(clave, art, palette) {
  const px = T / art.length; // 2 px del búfer por píxel de arte
  const canvas = document.createElement('canvas');
  canvas.width = art[0].length * px;
  canvas.height = art.length * px;
  const cx = canvas.getContext('2d');
  art.forEach((row, y) => {
    row.split('').forEach((ch, x) => {
      const color = palette[ch];
      if (!color) return;
      cx.fillStyle = color;
      cx.fillRect(x * px, y * px, px, px);
    });
  });
  spriteCache.set(clave, canvas);
  return canvas;
}

let ditherCache = null;

// Trama de puntos muy suave para que el suelo no sea un color plano.
function ditherPattern(ctx) {
  if (ditherCache) return ditherCache;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 4;
  const cx = c.getContext('2d');
  cx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  cx.fillRect(0, 0, 2, 2);
  cx.fillRect(2, 2, 2, 2);
  ditherCache = ctx.createPattern(c, 'repeat');
  return ditherCache;
}

// ---------------------------------------------------------------- utilidades
function mixHex(a, b, t) {
  const k = Math.max(0, Math.min(1, t));
  const ca = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const cb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  const out = ca.map((v, i) => Math.round(v + (cb[i] - v) * k));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

// Búfer de "píxeles gordos": un único lienzo reutilizado entre fotogramas.
let buffer = null;

function getBuffer(w, h) {
  if (!buffer) {
    buffer = document.createElement('canvas');
    buffer.ctx = buffer.getContext('2d');
  }
  if (buffer.width !== w || buffer.height !== h) {
    buffer.width = w;
    buffer.height = h;
  }
  return buffer;
}

/** Hash determinista: la decoración del suelo nunca parpadea entre fotogramas. */
function cellHash(x, y) {
  return (x * 73856093) ^ (y * 19349663);
}

function glow(b, cx, cy, radius, color, alpha) {
  const grad = b.createRadialGradient(cx, cy, 1, cx, cy, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  b.globalAlpha = alpha;
  b.fillStyle = grad;
  b.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
  b.globalAlpha = 1;
}

// ---------------------------------------------------------------- suelo
function drawBackground(b, L, colors) {
  const w = L.cols * T;
  const h = L.rows * T;
  b.fillStyle = colors.bg;
  b.fillRect(0, 0, w, h);

  b.fillStyle = ditherPattern(b);
  b.fillRect(0, 0, w, h);

  b.strokeStyle = colors.grid;
  b.globalAlpha = 0.45;
  b.lineWidth = 1;
  b.beginPath();
  for (let i = 1; i < L.cols; i += 1) {
    b.moveTo(i * T + 0.5, 0);
    b.lineTo(i * T + 0.5, h);
  }
  for (let i = 1; i < L.rows; i += 1) {
    b.moveTo(0, i * T + 0.5);
    b.lineTo(w, i * T + 0.5);
  }
  b.stroke();
  b.globalAlpha = 1;

  // Briznas, piedras y grietas: el suelo tiene vida aunque nadie lo mire.
  for (let y = 0; y < L.rows; y += 1) {
    for (let x = 0; x < L.cols; x += 1) {
      const hsh = cellHash(x, y);
      const pick = Math.abs(hsh) % 11;
      if (pick > 2) continue;
      const px = x * T;
      const py = y * T;
      const jx = Math.abs(hsh >> 3) % 9;
      const jy = Math.abs(hsh >> 7) % 9;
      if (pick === 0) {
        b.fillStyle = colors.wallTop;
        b.globalAlpha = 0.28;
        b.fillRect(px + 3 + jx, py + 5 + jy, 2, 4);
        b.fillRect(px + 6 + jx, py + 4 + jy, 2, 3);
        b.fillRect(px + 9 + jx, py + 6 + jy, 2, 3);
      } else if (pick === 1) {
        b.fillStyle = colors.grid;
        b.globalAlpha = 0.7;
        b.fillRect(px + 4 + jx, py + 8 + jy, 5, 3);
        b.fillRect(px + 5 + jx, py + 7 + jy, 3, 1);
      } else {
        b.fillStyle = '#000';
        b.globalAlpha = 0.22;
        b.fillRect(px + 2 + jx, py + 11, 6, 1);
        b.fillRect(px + 8 + jx, py + 12, 3, 1);
      }
      b.globalAlpha = 1;
    }
  }
}


// Fondo estático cacheado por paleta y dimensiones: evita recorrer todas las
// casillas decorativas en cada fotograma. El derrumbe solo cambia entre pocos
// tonos discretos, por lo que el caché se mantiene pequeño y acotado.
const backgroundCache = new Map();

function getBackground(L, colors) {
  const key = [L.cols, L.rows, colors.bg, colors.grid, colors.wallTop].join('|');
  const cached = backgroundCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = L.cols * T;
  canvas.height = L.rows * T;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawBackground(ctx, L, colors);

  backgroundCache.set(key, canvas);
  if (backgroundCache.size > 12) {
    backgroundCache.delete(backgroundCache.keys().next().value);
  }
  return canvas;
}

function drawWalls(b, L) {
  const wall = sprite('wall');
  for (let y = 0; y < L.rows; y += 1) {
    for (let x = 0; x < L.cols; x += 1) {
      if (L.grid[y][x]) b.drawImage(wall, x * T, y * T);
    }
  }
}

// ---------------------------------------------------------------- peligro
function hazardBand(L, h, i) {
  if (h.dir === 'up') return { x: 0, y: (L.rows - 1 - i) * T, w: L.cols * T, h: T };
  if (h.dir === 'down') return { x: 0, y: i * T, w: L.cols * T, h: T };
  if (h.dir === 'left') return { x: (L.cols - 1 - i) * T, y: 0, w: T, h: L.rows * T };
  return { x: i * T, y: 0, w: T, h: L.rows * T };
}

function drawHazard(b, engine, pal) {
  const L = engine.levelState;
  const h = L.hazard;
  if (!h) return;
  const time = engine.time;

  // Bandas ya cubiertas: más claras cuanto más cerca del frente.
  for (let i = 0; i < h.covered; i += 1) {
    const r = hazardBand(L, h, i);
    const heat = Math.min(1, Math.max(0, 1 - (h.covered - 1 - i) / 8));
    b.fillStyle = mixHex(pal.hazard, pal.hazardTop, heat * 0.4);
    b.fillRect(r.x, r.y, r.w, r.h);

    const horizontal = r.w > r.h;
    const count = horizontal ? L.cols : L.rows;
    for (let j = 0; j < count; j += 1) {
      if ((i + j) % 2 === 0) continue;
      const seed = Math.abs(Math.sin((i * 31 + j * 17) * 0.7)) % 1;
      const pulse = 0.5 + 0.5 * Math.sin(time / 420 + seed * 6.28);
      const cx = r.x + (horizontal ? j * T + 4 + Math.floor(seed * 8) : 7);
      const cy = r.y + (horizontal ? 7 : j * T + 4 + Math.floor(seed * 8));
      b.fillStyle = '#fff2c2';
      b.globalAlpha = 0.18 + 0.4 * pulse;
      b.fillRect(cx, cy, 2, 2);
      b.fillStyle = pal.hazardTop;
      b.globalAlpha = 0.16;
      b.fillRect(cx - 3, cy + 3, 6, 2);
    }
    b.globalAlpha = 1;
  }

  // Filo brillante del frente.
  if (h.covered > 0) {
    const edge = hazardBand(L, h, h.covered - 1);
    b.save();
    b.shadowColor = pal.hazardTop;
    b.shadowBlur = 6;
    b.fillStyle = pal.hazardTop;
    if (h.dir === 'up') b.fillRect(edge.x, edge.y, edge.w, 3);
    else if (h.dir === 'down') b.fillRect(edge.x, edge.y + edge.h - 3, edge.w, 3);
    else if (h.dir === 'left') b.fillRect(edge.x, edge.y, 3, edge.h);
    else b.fillRect(edge.x + edge.w - 3, edge.y, 3, edge.h);
    b.restore();
  }

  // Aviso de la siguiente fila.
  const warn = engine.hazardWarnRatio();
  const axisLen = h.dir === 'up' || h.dir === 'down' ? L.rows : L.cols;
  if (warn > 0 && h.covered < axisLen) {
    const r = hazardBand(L, h, h.covered);
    b.fillStyle = pal.hazardTop;
    b.globalAlpha = 0.1 + 0.28 * warn;
    b.fillRect(r.x, r.y, r.w, r.h);
    b.globalAlpha = 0.5 + 0.5 * warn;
    b.setLineDash([3, 3]);
    b.lineDashOffset = -time / 60;
    b.strokeStyle = pal.hazardTop;
    b.lineWidth = 1;
    b.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    b.setLineDash([]);
    b.lineDashOffset = 0;
    b.globalAlpha = 1;

    // Piedras cayendo: anticipan la fila que va a cubrirse.
    const horizontal = r.w > r.h;
    const slots = Math.min(9, Math.max(4, Math.round((horizontal ? r.w : r.h) / T)));
    for (let i = 0; i < slots; i += 1) {
      const seed = Math.abs(Math.sin((i + 1) * 12.9898 + h.covered * 78.233)) % 1;
      const fall = (warn + seed * 0.7) % 1;
      const cx = Math.round(r.x + (horizontal ? (i + 0.5) * (r.w / slots) : r.w * 0.5));
      const cy = Math.round(
        r.y + (horizontal ? r.h * (0.05 + 0.75 * fall) : (i + 0.5) * (r.h / slots)),
      );
      const size = seed > 0.5 ? 3 : 2;
      b.fillStyle = '#5c5470';
      b.fillRect(cx - size, cy - size, size * 2, size * 2);
      b.fillStyle = '#b9aec9';
      b.fillRect(cx - size, cy - size, size * 2, 1);
      b.globalAlpha = 0.35;
      b.fillRect(cx, cy - size - 6, 1, 6);
      b.globalAlpha = 1;
    }
  }
}

function drawForecast(b, engine, pal) {
  const L = engine.levelState;
  const h = L.hazard;
  if (!engine.cartografo || !h || L.rest) return;
  const axisLen = h.dir === 'up' || h.dir === 'down' ? L.rows : L.cols;
  for (let k = 1; k <= 3; k += 1) {
    const idx = h.covered + k;
    if (idx >= axisLen) break;
    const r = hazardBand(L, h, idx);
    b.fillStyle = pal.hazardTop;
    b.globalAlpha = 0.12 - k * 0.025;
    b.fillRect(r.x, r.y, r.w, r.h);
    b.globalAlpha = 0.4 - k * 0.09;
    b.setLineDash([2, 4]);
    b.strokeStyle = pal.hazardTop;
    b.lineWidth = 1;
    b.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    b.setLineDash([]);
    b.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- obstáculos
function drawTemps(b, L, time) {
  const crate = sprite('crate');
  L.temps.forEach((t) => {
    t.cells.forEach((c) => {
      const px = c.x * T;
      const py = c.y * T;
      if (t.state === 'solid') {
        b.drawImage(crate, px, py);
      } else if (t.state === 'warn') {
        const pulse = 0.25 + 0.35 * Math.abs(Math.sin(time / 160));
        b.fillStyle = '#e4572e';
        b.globalAlpha = pulse * 0.45;
        b.fillRect(px + 2, py + 2, T - 4, T - 4);
        b.globalAlpha = Math.min(1, pulse + 0.3);
        b.setLineDash([2, 2]);
        b.strokeStyle = '#ff8f6a';
        b.lineWidth = 1;
        b.strokeRect(px + 1.5, py + 1.5, T - 3, T - 3);
        b.setLineDash([]);
        b.globalAlpha = 1;
      }
    });
  });
}

function drawMovers(b, L, time) {
  const mover = sprite('mover');
  L.movers.forEach((m) => {
    const c = m.path[m.idx];
    const pulse = 0.5 + 0.2 * Math.sin(time / 180);
    glow(b, c.x * T + 8, c.y * T + 8, 13, '#e4572e', pulse);
    b.drawImage(mover, c.x * T, c.y * T);
  });
}

function drawSweep(b, L, time) {
  const s = L.sweep;
  if (!s) return;
  if (s.x < 0) {
    b.fillStyle = '#e4572e';
    b.globalAlpha = 0.3 + 0.3 * Math.sin(time / 200);
    b.fillRect(0, 0, 3, L.rows * T);
    b.globalAlpha = 1;
    return;
  }
  const block = sprite('sweep');
  for (let y = 0; y < L.rows; y += 1) {
    const inGap = y >= s.gapY && y < s.gapY + s.gapLen;
    if (inGap) continue;
    b.drawImage(block, s.x * T, y * T);
  }
}

// ---------------------------------------------------------------- salida
function drawExit(b, L, pal, time) {
  const px = L.exit.x * T;
  const py = L.exit.y * T;
  if (L.exitUnlocked) {
    const pulse = 0.45 + Math.abs(Math.sin(time / 320)) * 0.45;
    glow(b, px + 8, py + 8, 22, pal.glow, pulse);
    const bob = Math.round(Math.sin(time / 300));
    b.drawImage(sprite('portal'), px, py + bob);
  } else {
    b.fillStyle = '#05040c';
    b.fillRect(px + 1, py + 1, T - 2, T - 2);
    b.globalAlpha = 0.45;
    b.drawImage(sprite('portal'), px, py);
    b.globalAlpha = 0.95;
    b.setLineDash([2, 2]);
    b.strokeStyle = '#f6e7c1';
    b.lineWidth = 1;
    b.strokeRect(px + 1.5, py + 1.5, T - 3, T - 3);
    b.setLineDash([]);
    b.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- manzanas
// Normal: manzana roja. Dorada: manzana con brillo. Cristal: gema cian.
// El halo crece con el multiplicador por cercanía al derrumbe.
function drawApples(b, engine, time) {
  const L = engine.levelState;
  L.apples.forEach((a, i) => {
    const px = a.x * T;
    const py = a.y * T;
    const mult = engine.appleDistanceMult(a.x, a.y);
    const halo = HALO[mult] || 0.55;
    const special = a.type !== 'normal';
    const bob = Math.round(Math.sin(time / 260 + i) * 1.5);

    let tint = '#e4572e';
    let name = 'apple';
    if (a.type === 'gold') {
      tint = '#ffc857';
      name = 'appleGold';
    } else if (a.type === 'crystal') {
      tint = '#5ad1e6';
      name = 'crystal';
    }

    glow(b, px + 8, py + 8 + bob, 9 + halo * 6, tint, special ? 0.65 : 0.4);
    b.drawImage(sprite(name), px, py + bob);

    if (a.type === 'gold') {
      const spark = (time / 120) % 6;
      if (spark < 1) {
        b.fillStyle = '#fff6d0';
        b.fillRect(px + 11, py + 3 + bob, 2, 2);
      }
    }

    // Marco extra en las zonas de multiplicador alto.
    if (mult >= 2) {
      b.strokeStyle = mult >= 3 ? '#ffe08a' : '#ff8f6a';
      b.globalAlpha = 0.85;
      b.lineWidth = 1;
      b.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
      b.globalAlpha = 1;
    }

    // Tiempo que le queda a las manzanas especiales.
    if (special && a.ttl !== Infinity && a.maxTtl) {
      const ratio = Math.max(0, a.ttl / a.maxTtl);
      b.fillStyle = 'rgba(0,0,0,0.6)';
      b.fillRect(px + 1, py, T - 2, 3);
      b.fillStyle = a.type === 'gold' ? '#ffc857' : '#5ad1e6';
      b.fillRect(px + 2, py + 1, Math.round((T - 4) * ratio), 1);
    }
  });
}

// ---------------------------------------------------------------- serpiente
// Deslizamiento fluido: cada segmento se interpola entre su casilla anterior y
// la actual. La lógica sigue avanzando por ticks enteros, así que las
// colisiones y el margen de gracia no cambian en nada.
function slideProgress(engine) {
  const dur = 1000 / Math.max(1, engine.tps());
  const elapsed = engine.time - (engine.lastTickAt || 0);
  if (!Number.isFinite(dur) || dur <= 0) return 1;
  return Math.max(0, Math.min(1, elapsed / dur));
}

function segmentPositions(L, t) {
  const prev = L.prevSnake && L.prevSnake.length ? L.prevSnake : L.snake;
  const out = [];
  for (let i = 0; i < L.snake.length; i += 1) {
    const cur = L.snake[i];
    const from = prev[i] || prev[prev.length - 1] || cur;
    out.push({
      x: from.x + (cur.x - from.x) * t,
      y: from.y + (cur.y - from.y) * t,
    });
  }
  return out;
}

function drawSnake(b, engine) {
  const L = engine.levelState;
  const total = L.snake.length;
  const pos = segmentPositions(L, slideProgress(engine));
  const shield = engine.run.shieldUses > 0;
  const flashing = L.shieldFlash > 0;
  const boost = L.effects.impulso > 0;
  const aspecto = engine.options.aspecto || ASPECTO_INICIAL;
  const colores = coloresDe(aspecto);
  const time = engine.time;

  const px = pos.map((p) => ({ x: Math.round(p.x * T), y: Math.round(p.y * T) }));

  // Sombra
  b.globalAlpha = 0.25;
  b.fillStyle = '#000';
  px.forEach((s) => b.fillRect(s.x + 3, s.y + 12, T - 6, 4));
  b.globalAlpha = 1;

  // Espina dorsal: une los segmentos para que se lea como UNA criatura.
  const spine = (w, color) => {
    b.fillStyle = color;
    for (let i = 1; i < px.length; i += 1) {
      const a = px[i - 1];
      const c = px[i];
      if (Math.abs(a.x - c.x) > T * 2 || Math.abs(a.y - c.y) > T * 2) continue;
      const ax = a.x + 8;
      const ay = a.y + 8;
      const bx = c.x + 8;
      const by = c.y + 8;
      b.fillRect(
        Math.min(ax, bx) - w / 2,
        Math.min(ay, by) - w / 2,
        Math.abs(ax - bx) + w,
        Math.abs(ay - by) + w,
      );
    }
  };
  spine(9, flashing ? FLASH : colores.contorno);
  spine(5, flashing ? FLASH : colores.cuerpo);

  for (let i = total - 1; i >= 1; i -= 1) {
    const isTail = i === total - 1;
    b.drawImage(spriteSerpiente(isTail ? 'tail' : 'body', aspecto, flashing), px[i].x, px[i].y);
  }

  const head = px[0];
  if (boost) glow(b, head.x + 8, head.y + 8, 16, '#ffc857', 0.55);

  // Cabeza (girada según la dirección)
  const d = L.dir;
  const angle = d.x === 1 ? 0 : d.x === -1 ? Math.PI : d.y === 1 ? Math.PI / 2 : -Math.PI / 2;
  b.save();
  b.translate(head.x + 8, head.y + 8);
  b.rotate(angle);
  b.drawImage(spriteSerpiente('head', aspecto, flashing), -8, -8);
  b.restore();

  // Aura de escudo
  if (shield) {
    b.globalAlpha = 0.45 + Math.abs(Math.sin(time / 260)) * 0.35;
    b.strokeStyle = '#5ad1e6';
    b.lineWidth = 2;
    b.strokeRect(head.x + 1, head.y + 1, T - 2, T - 2);
    b.globalAlpha = 1;
  }

  // Destello de invulnerabilidad tras absorber un golpe.
  if (L.invuln > 0) {
    const pulse = 0.45 + 0.35 * Math.sin(time / 90);
    const grow = Math.round(3 + 2 * pulse);
    b.globalAlpha = Math.min(1, pulse + 0.2);
    b.strokeStyle = '#a8f0ff';
    b.lineWidth = 2;
    b.strokeRect(head.x - grow, head.y - grow, T + grow * 2, T + grow * 2);
    b.globalAlpha = 1;
  }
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
    b.fillStyle = it.bought ? '#1d1839' : affordable ? '#10281a' : '#2a2210';
    b.fillRect(px + 1, py + 1, T - 2, T - 2);
    b.strokeStyle = it.bought ? '#3d3468' : affordable ? '#4ad66d' : '#c8892b';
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

/** Oscurece los bordes: el tablero gana profundidad sin recargar. */
function drawVignette(b, L) {
  const w = L.cols * T;
  const h = L.rows * T;
  const radius = Math.max(w, h);
  const grad = b.createRadialGradient(w / 2, h / 2, radius * 0.3, w / 2, h / 2, radius * 0.78);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.5)');
  b.fillStyle = grad;
  b.fillRect(0, 0, w, h);
}

// ---------------------------------------------------------------- textos
// Se escriben sobre el lienzo real (no sobre el búfer) para que se lean nítidos.
const FONT_PIXEL = '"Press Start 2P", ui-monospace, monospace';
const FONT_BODY = 'Cifras, "Pixelify Sans", ui-sans-serif, system-ui, sans-serif';

function hardText(ctx, text, x, y, color) {
  ctx.fillStyle = '#000';
  ctx.fillText(text, x + 1, y + 1);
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
    ctx.font = `${Math.max(8, Math.round(cell * style.scale * 0.9))}px ${FONT_PIXEL}`;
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
    ctx.font = `700 ${Math.max(11, Math.round(cell * 0.5))}px ${FONT_BODY}`;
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

  const base = PALETTE[L.zone] || PALETTE.meadow;
  const warm = WARM[L.zone] || WARM.meadow;

  // El nivel se calienta a medida que avanza el derrumbe.
  const axis = L.hazard ? (L.hazard.dir === 'up' || L.hazard.dir === 'down' ? L.rows : L.cols) : 1;
  const heat = L.hazard ? Math.min(1, L.hazard.covered / Math.max(1, axis)) : 0;
  const colors = { ...base, bg: mixHex(base.bg, warm.bg, heat * 0.85) };

  const buf = getBuffer(L.cols * T, L.rows * T);
  const b = buf.ctx;
  b.setTransform(1, 0, 0, 1, 0, 0);
  b.imageSmoothingEnabled = false;
  b.globalAlpha = 1;

  // Sin desplazamientos: la cuadrícula dibujada coincide con la lógica.
  const background = getBackground(L, colors);
  if (background) b.drawImage(background, 0, 0);
  else drawBackground(b, L, colors);
  drawWalls(b, L);
  drawRestItems(b, engine);
  // Movimiento reducido: los adornos se quedan quietos.
  const adorno = engine.options.reducirMovimiento ? 0 : engine.time;
  drawExit(b, L, base, adorno);
  drawTemps(b, L, engine.time);
  drawSweep(b, L, engine.time);
  drawHazard(b, engine, base);
  drawForecast(b, engine, base);
  drawMovers(b, L, engine.time);
  drawApples(b, engine, adorno);
  drawRadar(b, engine, adorno);
  if (engine.state !== 'transition') drawSnake(b, engine);
  drawVignette(b, L);
  drawDeath(b, engine);

  // Ampliar el búfer al tamaño real sin suavizado: píxeles nítidos.
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(buf, 0, 0, buf.width, buf.height, 0, 0, size, size);

  const cell = size / L.cols;
  drawRestLabels(ctx, engine, cell);
  drawFloats(ctx, L, cell);
}
