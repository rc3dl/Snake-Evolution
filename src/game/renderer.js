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
// El suelo es lo más oscuro y tranquilo; la piedra se aparta por su canto claro.
const PALETTE = {
  meadow: { bg: '#16241c', bg2: '#1a2a20', detalle: '#2f4d38', hazardTop: '#e0a45c', hazard: 'escombro', glow: '#b48cff' },
  cave: { bg: '#131b20', bg2: '#172127', detalle: '#2a3a42', hazardTop: '#ff9a3c', hazard: 'lava', glow: '#b48cff' },
};

// El nivel se calienta a medida que avanza el derrumbe.
const WARM = {
  meadow: { bg: '#2b1d12', bg2: '#322315' },
  cave: { bg: '#2c140e', bg2: '#351a12' },
};

const PELIGRO = '#e4513a';

// Halo de la manzana según su multiplicador por distancia al derrumbe.
const HALO = { 0.5: 0.3, 1: 0.55, 2: 1, 3: 1.4 };

const FLOAT_STYLE = {
  coin: { color: '#f1e4c3', scale: 0.6 },
  gold: { color: '#ffcb62', scale: 0.7 },
  'coin-warm': { color: '#f09a34', scale: 0.76 },
  'coin-hot': { color: '#ffedb0', scale: 0.9 },
  shield: { color: '#7fc4cf', scale: 0.65 },
};

// ---------------------------------------------------------------- sprites
const ART = {
  // Cabeza vista desde arriba, mirando a la derecha: simétrica para poder girarla.
  head: [
    '................',
    '....KKKKKK......',
    '..KKccccccKKK...',
    '.KccccWWWcccKK..',
    '.KccccWbbccccccK',
    '.KccccWbbccccccK',
    '.KcccccccccccccK',
    '.KccrrrcccccccKK',
    '.KccrrrcccccccKK',
    '.KcccccccccccccK',
    '.KccccWbbccccccK',
    '.KccccWbbccccccK',
    '.KccccWWWcccKK..',
    '..KKccccccKKK...',
    '....KKKKKK......',
    '................',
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
  crate: [
    'WWWWWWWW',
    'wwwwwwww',
    'wdwwwwdw',
    'wwddddww',
    'wwwwwwww',
    'wdwwwwdw',
    'dddddddd',
    'dddddddd',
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
  crate: { W: '#d9a55a', w: '#a8702c', d: '#5e3a14' },
  sweep: { W: '#ff8f6a', w: '#b83a1b', d: '#5a1a0a' },
  mover: { R: '#8f2b12', r: '#e4572e', W: '#ffe9d0', B: '#1a0a06' },
};

const FLASH = '#fff6da';

// Qué dibujo y qué paleta usa cada variante.
const SPRITE_SETS = {
  apple: ['apple', PAL.apple],
  appleGold: ['apple', PAL.appleGold],
  crystal: ['crystal', PAL.crystal],
  portal: ['portal', PAL.portal],
  crate: ['crate', PAL.crate],
  sweep: ['crate', PAL.sweep],
  mover: ['mover', PAL.mover],
};

const spriteCache = new Map();

function sprite(name) {
  const cached = spriteCache.get(name);
  if (cached) return cached;
  const [artName, palette] = SPRITE_SETS[name];
  return crearSprite(name, ART[artName], palette);
}

// Cabeza con los colores del aspecto. `destello`: al absorber un golpe, el mismo
// dibujo en un solo color.
function cabezaSerpiente(aspecto, destello) {
  const clave = `cabeza:${destello ? 'destello' : aspecto}`;
  const cached = spriteCache.get(clave);
  if (cached) return cached;
  const c = coloresDe(aspecto);
  const paleta = { K: c.contorno, c: c.cabeza, r: c.rombo, W: '#fff6da', b: '#0b1113' };
  if (destello) Object.keys(paleta).forEach((k) => { paleta[k] = FLASH; });
  return crearSprite(clave, ART.head, paleta);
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

// Casilla dibujada con código, guardada para no repetir el trabajo.
function casilla(clave, pintar) {
  const cached = spriteCache.get(clave);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = T;
  canvas.height = T;
  pintar(canvas.getContext('2d'));
  spriteCache.set(clave, canvas);
  return canvas;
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

// ---------------------------------------------------------------- suelo
// Losas alternas, apenas distintas: se cuentan las casillas de un vistazo sin
// necesitar líneas de cuadrícula.
function drawBackground(b, L, colors) {
  for (let y = 0; y < L.rows; y += 1) {
    for (let x = 0; x < L.cols; x += 1) {
      const px = x * T;
      const py = y * T;
      const hsh = Math.abs(cellHash(x, y));
      b.fillStyle = (x + y) % 2 ? colors.bg2 : colors.bg;
      b.fillRect(px, py, T, T);
      if (hsh % 9) continue;
      const jx = (hsh >> 3) % 8;
      const jy = (hsh >> 7) % 8;
      b.fillStyle = colors.detalle;
      if (L.zone === 'cave') {
        // Grieta corta.
        b.fillRect(px + 2 + jx, py + 4 + jy, 4, 1);
        b.fillRect(px + 5 + jx, py + 5 + jy, 1, 3);
      } else {
        // Mata de hierba.
        b.fillRect(px + 2 + jx, py + 5 + jy, 1, 3);
        b.fillRect(px + 4 + jx, py + 3 + jy, 1, 5);
        b.fillRect(px + 6 + jx, py + 4 + jy, 1, 4);
      }
    }
  }
}

// Fondo estático cacheado por paleta y dimensiones: evita recorrer todas las
// casillas decorativas en cada fotograma. El derrumbe solo cambia entre pocos
// tonos discretos, por lo que el caché se mantiene pequeño y acotado.
const backgroundCache = new Map();

function getBackground(L, colors) {
  const key = [L.zone, L.cols, L.rows, colors.bg].join('|');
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

// Bloque de piedra según los vecinos que tenga: el canto claro va arriba, la cara
// oscura abajo, y los bloques pegados se leen como un solo muro.
function bloque(arriba, abajo, izquierda, derecha, variante) {
  return casilla(`muro:${+arriba}${+abajo}${+izquierda}${+derecha}${variante}`, (c) => {
    const poner = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    poner('#5b6b6c', 0, 0, T, T);
    // Juntas de sillar.
    poner('#485658', 0, 7, T, 1);
    poner('#485658', variante ? 4 : 10, 0, 1, 7);
    poner('#485658', variante ? 11 : 5, 8, 1, 8);
    poner('#6d7e7e', 2 + variante * 5, 3, 3, 1);
    if (!arriba) { poner('#a9b8b1', 0, 0, T, 2); poner('#7f908d', 0, 2, T, 1); }
    if (!abajo) { poner('#2f3b3e', 0, T - 5, T, 5); poner('#1b2427', 0, T - 1, T, 1); poner('#232d30', variante ? 11 : 5, T - 5, 1, 4); }
    if (!izquierda) poner('#7f908d', 0, 0, 1, abajo ? T : T - 5);
    if (!derecha) poner('#38464a', T - 1, 2, 1, T - 2);
  });
}

function drawWalls(b, L) {
  const hay = (x, y) => Boolean(L.grid[y] && L.grid[y][x]);
  for (let y = 0; y < L.rows; y += 1) {
    for (let x = 0; x < L.cols; x += 1) {
      if (!hay(x, y)) continue;
      const variante = Math.abs(cellHash(x, y)) % 2;
      b.drawImage(bloque(hay(x, y - 1), hay(x, y + 1), hay(x - 1, y), hay(x + 1, y), variante), x * T, y * T);
      if (!hay(x, y + 1)) {
        b.fillStyle = 'rgba(0, 0, 0, 0.35)';
        b.fillRect(x * T, (y + 1) * T, T, 3);
      }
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

const VARIANTES = 5;

// Lo que ya ha caído: cascotes en la pradera, costra y lava en las cuevas.
function terrenoCaido(tipo, variante) {
  return casilla(`${tipo}:${variante}`, (c) => {
    const azar = (n) => { const v = Math.sin((variante + 1) * 91.7 + n * 37.3) * 9973; return v - Math.floor(v); };
    const poner = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
    if (tipo === 'lava') {
      // Lava viva con placas de costra sueltas, de tamaños desiguales.
      poner('#b83c16', 0, 0, T, T);
      for (let i = 0; i < 5; i += 1) poner(i % 2 ? '#ff9a3c' : '#e0661f', Math.floor(azar(i) * 12), Math.floor(azar(i + 5) * 15), 4 + Math.floor(azar(i + 9) * 5), 1);
      for (let i = 0; i < 1 + variante % 3; i += 1) {
        const x = Math.floor(azar(i + 20) * 9);
        const y = Math.floor(azar(i + 30) * 11);
        const w = 5 + Math.floor(azar(i + 40) * 5);
        poner('#3a120c', x + 1, y, w - 2, 5);
        poner('#3a120c', x, y + 1, w, 3);
        poner('#7a2a14', x + 1, y, w - 2, 1);
      }
      return;
    }
    poner('#241710', 0, 0, T, T);
    for (let i = 0; i < 6; i += 1) {
      const w = 5 + Math.floor(azar(i) * 4);
      const h = 4 + Math.floor(azar(i + 7) * 3);
      const x = Math.min(T - w, (i % 2) * 7 + Math.floor(azar(i + 14) * 3));
      const y = Math.min(T - h, Math.floor(i / 2) * 5 + Math.floor(azar(i + 21) * 2));
      poner('#1a0f09', x, y, w, h);
      poner(i % 3 ? '#6f4c2e' : '#85603a', x, y, w - 1, h - 1);
      poner(i % 3 ? '#93693f' : '#b0834f', x, y, w - 1, 1);
    }
  });
}

// Suelo a punto de ceder. Cuanto más cerca, más grietas.
function grietas(variante, nivel) {
  return casilla(`grieta:${variante}:${nivel}`, (c) => {
    c.fillStyle = '#060809';
    let x = 1 + (variante * 3) % 6;
    let y = 2;
    for (let i = 0; i < 5 + nivel * 4; i += 1) {
      const giro = Math.abs(cellHash(variante * 7 + i, nivel * 3 + i * 5)) % 4;
      const w = giro % 2 ? 3 : 1;
      const h = giro % 2 ? 1 : 3;
      c.fillRect(x, y, w, h);
      x = (x + (giro % 2 ? 3 : giro - 1) + T) % (T - 2);
      y = (y + (giro % 2 ? giro - 2 : 3) + T) % (T - 2);
    }
  });
}

function drawHazard(b, engine, pal) {
  const L = engine.levelState;
  const h = L.hazard;
  if (!h || L.rest) return;
  const time = engine.time;
  const enFilas = h.dir === 'up' || h.dir === 'down';
  const largo = enFilas ? L.cols : L.rows;
  const total = enFilas ? L.rows : L.cols;
  const porCasilla = (r, pintar) => {
    for (let j = 0; j < largo; j += 1) pintar(r.x + (enFilas ? j * T : 0), r.y + (enFilas ? 0 : j * T), j);
  };
  // Franja de `g` píxeles en el lado por el que avanza.
  const frente = (r, g) => {
    if (h.dir === 'up') b.fillRect(r.x, r.y, r.w, g);
    else if (h.dir === 'down') b.fillRect(r.x, r.y + r.h - g, r.w, g);
    else if (h.dir === 'left') b.fillRect(r.x, r.y, g, r.h);
    else b.fillRect(r.x + r.w - g, r.y, g, r.h);
  };

  for (let i = 0; i < h.covered; i += 1) {
    const r = hazardBand(L, h, i);
    porCasilla(r, (x, y, j) => {
      b.drawImage(terrenoCaido(pal.hazard, Math.abs(cellHash(i, j)) % VARIANTES), x, y);
      if (pal.hazard === 'lava' && (i * 7 + j * 5) % 6 === 0) {
        b.globalAlpha = 0.5 + 0.5 * Math.sin(time / 380 + i + j * 2);
        b.fillStyle = '#ffedb0';
        b.fillRect(x + 6, y + 7, 3, 2);
        b.globalAlpha = 1;
      }
    });
    // Lo más lejano se apaga: importa el frente.
    b.fillStyle = `rgba(6, 9, 10, ${Math.min(0.55, (h.covered - 1 - i) * 0.12)})`;
    b.fillRect(r.x, r.y, r.w, r.h);
  }
  if (h.covered > 0) {
    b.fillStyle = pal.hazardTop;
    frente(hazardBand(L, h, h.covered - 1), 2);
  }

  // La próxima fila en caer está siempre marcada; al acercarse la hora se agrieta
  // más, se enrojece y late.
  if (h.covered < total) {
    const aviso = engine.hazardWarnRatio();
    const r = hazardBand(L, h, h.covered);
    porCasilla(r, (x, y, j) => b.drawImage(grietas(j % 7, aviso > 0.5 ? 2 : aviso > 0 ? 1 : 0), x, y));
    b.fillStyle = PELIGRO;
    if (aviso > 0) {
      const late = Math.sin(time / 90) > 0 ? 1 : 0.6;
      b.globalAlpha = (0.2 + 0.4 * aviso) * late;
      b.fillRect(r.x, r.y, r.w, r.h);
    }
    b.globalAlpha = aviso > 0 ? 1 : 0.45;
    frente(r, 1);
    b.globalAlpha = 1;
  }
}

// Cartógrafo: las tres filas siguientes, con grietas cada vez más tenues.
function drawForecast(b, engine) {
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
      b.drawImage(grietas((j + k) % 7, 0), r.x + (enFilas ? j * T : 0), r.y + (enFilas ? 0 : j * T));
    }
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
    b.fillStyle = '#06090a';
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

// Un cuerpo continuo con rombos, como la guardiana del campamento.
function drawSnake(b, engine) {
  const L = engine.levelState;
  const flashing = L.shieldFlash > 0;
  const aspecto = engine.options.aspecto || ASPECTO_INICIAL;
  const colores = coloresDe(aspecto);
  const time = engine.time;
  const px = segmentPositions(L, slideProgress(engine)).map((p) => ({ x: Math.round(p.x * T), y: Math.round(p.y * T) }));
  const ultimo = px.length - 1;

  // Une los centros de los segmentos; la cola se afina en los dos últimos.
  const cuerpo = (grosor, color, dy = 0) => {
    b.fillStyle = color;
    for (let i = 1; i <= ultimo; i += 1) {
      const a = px[i - 1];
      const c = px[i];
      if (Math.abs(a.x - c.x) > T * 2 || Math.abs(a.y - c.y) > T * 2) continue;
      const w = Math.max(2, grosor - (i === ultimo ? 6 : i === ultimo - 1 && ultimo > 3 ? 2 : 0));
      b.fillRect(Math.min(a.x, c.x) + 8 - w / 2, Math.min(a.y, c.y) + 8 - w / 2 + dy, Math.abs(a.x - c.x) + w, Math.abs(a.y - c.y) + w);
    }
  };
  b.globalAlpha = 0.35;
  cuerpo(11, '#000', 3);
  b.globalAlpha = 1;
  cuerpo(12, flashing ? FLASH : colores.contorno);
  cuerpo(8, flashing ? FLASH : colores.cuerpo);

  if (!flashing) {
    // Rombos en segmentos alternos: se cuentan y dan sensación de avance.
    for (let i = 2; i < ultimo; i += 2) {
      const { x, y } = px[i];
      b.fillStyle = colores.rombo;
      b.fillRect(x + 7, y + 5, 2, 6);
      b.fillRect(x + 5, y + 7, 6, 2);
      b.fillRect(x + 6, y + 6, 4, 4);
      b.fillStyle = colores.brillo;
      b.fillRect(x + 7, y + 5, 1, 2);
    }
  }

  const head = px[0];
  const cx = head.x + 8;
  const cy = head.y + 8;
  if (L.effects.impulso > 0) glow(b, cx, cy, 18, '#ffcb62', 0.6);

  const d = L.dir;
  const angle = d.x === 1 ? 0 : d.x === -1 ? Math.PI : d.y === 1 ? Math.PI / 2 : -Math.PI / 2;
  b.save();
  b.translate(cx, cy);
  b.rotate(angle);
  b.drawImage(cabezaSerpiente(aspecto, flashing), -8, -8);
  b.restore();

  if (engine.run.shieldUses > 0) anillo(b, cx, cy, 12, '#7fc4cf', 0.55 + Math.abs(Math.sin(time / 260)) * 0.35);
  if (L.invuln > 0) anillo(b, cx, cy, 14 + Math.round(Math.sin(time / 90)), '#e6faff', 0.9);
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

/** Oscurece los bordes: el tablero gana profundidad sin recargar. */
function drawVignette(b, L) {
  const w = L.cols * T;
  const h = L.rows * T;
  const radius = Math.max(w, h);
  const grad = b.createRadialGradient(w / 2, h / 2, radius * 0.3, w / 2, h / 2, radius * 0.78);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.36)');
  b.fillStyle = grad;
  b.fillRect(0, 0, w, h);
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

  const base = PALETTE[L.zone] || PALETTE.meadow;
  const warm = WARM[L.zone] || WARM.meadow;

  // El nivel se calienta a medida que avanza el derrumbe.
  const axis = L.hazard ? (L.hazard.dir === 'up' || L.hazard.dir === 'down' ? L.rows : L.cols) : 1;
  const heat = L.hazard ? Math.min(1, L.hazard.covered / Math.max(1, axis)) : 0;
  const colors = { ...base, bg: mixHex(base.bg, warm.bg, heat * 0.85), bg2: mixHex(base.bg2, warm.bg2, heat * 0.85) };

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
  drawForecast(b, engine);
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
