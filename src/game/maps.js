// Mapas diseñados manualmente (una letra por casilla).
// '.' = libre   '#' = muro fijo
// Los obstáculos móviles, temporales y el muro barredor se definen por nivel.

import { CONFIG } from './config';

const openRows = (n) => Array.from({ length: n }, () => '.'.repeat(n));

const MAP20 = {
  1: openRows(20),
  2: openRows(20),
  3: [
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '......######........',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '........######......',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
  ],
  4: [
    '....................',
    '....................',
    '....................',
    '....##....##....##..',
    '....................',
    '....................',
    '....................',
    '..##....####....##..',
    '....................',
    '....................',
    '....................',
    '....................',
    '....##....##....##..',
    '....................',
    '....................',
    '....................',
    '..##....####....##..',
    '....................',
    '....................',
    '....................',
  ],
  5: [
    '....................',
    '....................',
    '...##....##....##...',
    '....................',
    '....................',
    '.##....##....##.....',
    '....................',
    '....................',
    '....................',
    '...####....####.....',
    '....................',
    '....................',
    '....................',
    '.##....##....##.....',
    '....................',
    '....................',
    '....................',
    '...##....##....##...',
    '....................',
    '....................',
  ],
  6: [
    '....................',
    '.####.####.####.###.',
    '....................',
    '....................',
    '.####.####.####.###.',
    '....................',
    '....................',
    '.####.####.####.###.',
    '....................',
    '....................',
    '.####.####.####.###.',
    '....................',
    '....................',
    '.####.####.####.###.',
    '....................',
    '....................',
    '.####.####.####.###.',
    '....................',
    '....................',
    '....................',
  ],
  7: openRows(20),
  8: openRows(20),
  9: [
    '....................',
    '....................',
    '...##....##....##...',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '......####..........',
    '....................',
    '....................',
    '....................',
    '....##....##....##..',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
  ],
  10: [
    '....................',
    '....................',
    '..##....##....##....',
    '..##....##....##....',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '....................',
    '..##....##....##....',
    '..##....##....##....',
    '....................',
    '....................',
    '....................',
    '....................',
  ],
};

const WALLS_A16 = [
  '................',
  '................',
  '...##.....###...',
  '................',
  '................',
  '................',
  '....###..###....',
  '................',
  '................',
  '................',
  '...###..###.....',
  '................',
  '................',
  '................',
  '...##.....###...',
  '................',
];

const WALLS_B16 = [
  '................',
  '..##....##......',
  '................',
  '................',
  '....##....##....',
  '................',
  '................',
  '..##....##......',
  '................',
  '................',
  '....##....##....',
  '................',
  '................',
  '..##....##......',
  '................',
  '................',
];

const CORRIDORS16 = [
  '................',
  '.####.####.####.',
  '................',
  '................',
  '.##.####.####.##',
  '................',
  '................',
  '.####.####.####.',
  '................',
  '................',
  '.##.####.####.##',
  '................',
  '................',
  '.####.####.####.',
  '................',
  '................',
];

const MAP16 = {
  1: openRows(16),
  2: openRows(16),
  3: WALLS_A16,
  4: WALLS_B16,
  5: WALLS_B16,
  6: CORRIDORS16,
  7: openRows(16),
  8: openRows(16),
  9: WALLS_A16,
  10: WALLS_A16,
};

// Borde desde el que entra el peligro de cada nivel ('up' = empieza abajo y sube).
const HAZARD_DIR = {
  1: 'up',
  2: 'up',
  3: 'up',
  4: 'left',
  5: 'up',
  6: 'right',
  7: 'up',
  8: 'down',
  9: 'left',
  10: 'up',
};

const cellKey = (x, y) => `${x},${y}`;

function linePath(x1, y1, x2, y2) {
  const path = [];
  const dx = Math.sign(x2 - x1);
  const dy = Math.sign(y2 - y1);
  let x = x1;
  let y = y1;
  path.push({ x, y });
  while (x !== x2 || y !== y2) {
    x += dx;
    y += dy;
    path.push({ x, y });
  }
  return path;
}

function rect(x, y, w, h) {
  const cells = [];
  for (let j = 0; j < h; j += 1) {
    for (let i = 0; i < w; i += 1) cells.push({ x: x + i, y: y + j });
  }
  return cells;
}

function buildObstacles(level, size) {
  const movers = [];
  const temps = [];
  let sweep = null;

  if (level === 7) {
    if (size === 20) {
      movers.push({ path: linePath(2, 5, 17, 5), interval: CONFIG.obstacles.moverInterval });
      movers.push({ path: linePath(17, 14, 2, 14), interval: CONFIG.obstacles.moverInterval });
    } else {
      movers.push({ path: linePath(2, 4, 13, 4), interval: CONFIG.obstacles.moverInterval });
      movers.push({ path: linePath(13, 11, 2, 11), interval: CONFIG.obstacles.moverInterval });
    }
  }

  if (level === 8) {
    const groups = size === 20
      ? [rect(4, 4, 3, 2), rect(13, 4, 3, 2), rect(8, 13, 3, 2)]
      : [rect(3, 3, 3, 2), rect(10, 3, 3, 2), rect(6, 11, 3, 2)];
    groups.forEach((cells, i) => {
      temps.push({
        cells,
        state: 'hidden',
        timer: i * 18,
        phaseOffset: i * 18,
      });
    });
  }

  if (level === 9) {
    if (size === 20) {
      movers.push({ path: linePath(2, 16, 17, 16), interval: CONFIG.obstacles.moverInterval });
    } else {
      movers.push({ path: linePath(2, 8, 13, 8), interval: CONFIG.obstacles.moverInterval });
    }
  }

  if (level === 10) {
    const gapLen = size === 20 ? 5 : 4;
    const gaps = size === 20 ? [3, 10, 15] : [2, 7, 11];
    sweep = {
      x: -1,
      timer: 0,
      rest: 0,
      gapLen,
      gaps,
      gi: 0,
      gapY: gaps[0],
    };
  }

  movers.forEach((m) => {
    m.idx = 0;
    m.dir = 1;
    m.timer = 0;
  });

  return { movers, temps, sweep };
}

function isFreeCell(grid, blocked, x, y, size) {
  if (x < 0 || y < 0 || x >= size || y >= size) return false;
  if (grid[y][x]) return false;
  if (blocked.has(cellKey(x, y))) return false;
  return true;
}

function findStart(grid, blocked, size) {
  const mid = Math.floor(size / 2);
  let best = null;
  let bestDist = Infinity;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!isFreeCell(grid, blocked, x, y, size)) continue;
      let neighbours = 0;
      if (isFreeCell(grid, blocked, x + 1, y, size)) neighbours += 1;
      if (isFreeCell(grid, blocked, x - 1, y, size)) neighbours += 1;
      if (isFreeCell(grid, blocked, x, y + 1, size)) neighbours += 1;
      if (isFreeCell(grid, blocked, x, y - 1, size)) neighbours += 1;
      if (neighbours < 2) continue;
      const dist = Math.abs(x - mid) + Math.abs(y - mid);
      if (dist < bestDist) {
        bestDist = dist;
        best = { x, y };
      }
    }
  }
  return best || { x: mid, y: mid };
}

function bfsFrom(grid, blocked, size, start) {
  const dist = new Map([[cellKey(start.x, start.y), 0]]);
  const queue = [{ x: start.x, y: start.y, d: 0 }];
  let maxD = 0;
  let farthest = { x: start.x, y: start.y };
  while (queue.length) {
    const cur = queue.shift();
    if (cur.d > maxD) {
      maxD = cur.d;
      farthest = { x: cur.x, y: cur.y };
    }
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const k = cellKey(nx, ny);
      if (dist.has(k)) continue;
      if (!isFreeCell(grid, blocked, nx, ny, size)) continue;
      dist.set(k, cur.d + 1);
      queue.push({ x: nx, y: ny, d: cur.d + 1 });
    }
  }
  return { dist, maxD, farthest };
}

// Distancia desde el borde de origen del peligro (mayor = más lejos del frente).
function originDistance(x, y, size, dir) {
  if (dir === 'up') return size - 1 - y;
  if (dir === 'down') return y;
  if (dir === 'left') return size - 1 - x;
  return x;
}

// La salida se coloca lejos del inicio y en el lado opuesto al frente, para
// que el jugador deba cruzar el tablero mientras el peligro avanza.
function pickExit(dist, maxD, size, dir, farthest) {
  const threshold = maxD * 0.6;
  let best = null;
  let bestScore = -Infinity;
  dist.forEach((d, key) => {
    if (d < threshold) return;
    const [x, y] = key.split(',').map(Number);
    const score = originDistance(x, y, size, dir) * 100 + d;
    if (score > bestScore) {
      bestScore = score;
      best = { x, y };
    }
  });
  return best || { x: farthest.x, y: farthest.y };
}

function pickDir(grid, blocked, start, size) {
  const candidates = [
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
    { x: -1, y: 0 },
  ];
  const length = CONFIG.snake.startLength;
  for (const dir of candidates) {
    let ok = true;
    for (let i = 0; i < length; i += 1) {
      if (!isFreeCell(grid, blocked, start.x - dir.x * i, start.y - dir.y * i, size)) {
        ok = false;
        break;
      }
    }
    if (ok) return dir;
  }
  return candidates[0];
}

export function buildLevel(level, arena) {
  const size = arena ? CONFIG.board.arenaCols : CONFIG.board.cols;
  const rows = (arena ? MAP16[level] : MAP20[level]) || openRows(size);

  const grid = [];
  for (let y = 0; y < size; y += 1) {
    const line = rows[y] || '';
    const row = new Uint8Array(size);
    for (let x = 0; x < size; x += 1) {
      row[x] = line[x] === '#' ? 1 : 0;
    }
    grid.push(row);
  }

  const { movers, temps, sweep } = buildObstacles(level, size);

  const blocked = new Set();
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (grid[y][x]) blocked.add(cellKey(x, y));
    }
  }
  temps.forEach((t) => t.cells.forEach((c) => blocked.add(cellKey(c.x, c.y))));

  let freeCount = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!grid[y][x]) freeCount += 1;
    }
  }

  const hazardDir = HAZARD_DIR[level] || 'up';
  const start = findStart(grid, blocked, size);
  const { dist, maxD, farthest } = bfsFrom(grid, blocked, size, start);
  const exit = pickExit(dist, maxD, size, hazardDir, farthest);
  const dir = pickDir(grid, blocked, start, size);

  const snake = [];
  for (let i = 0; i < CONFIG.snake.startLength; i += 1) {
    snake.push({ x: start.x - dir.x * i, y: start.y - dir.y * i });
  }

  return {
    size,
    cols: size,
    rows: size,
    grid,
    start,
    exit,
    dir,
    snake,
    movers,
    temps,
    sweep,
    freeCells: freeCount,
    hazardDir,
  };
}