// Escudo: absorbe una colisión, rompe el obstáculo si es rompible o gira
// hacia la dirección libre con más espacio. Nunca protege del peligro.

import { CONFIG } from './config';

const DIRS = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

const cellKey = (x, y) => `${x},${y}`;

export function absorb(engine, nx, ny) {
  const L = engine.levelState;
  if (engine.run.shieldUses <= 0) {
    engine.finish(false, 'death');
    return;
  }
  engine.run.shieldUses -= 1;
  L.prevSnake = L.snake.map((p) => ({ ...p }));
  L.invuln = CONFIG.shield.invulnTicks;
  L.pending = [];
  const broke = breakObstacleAt(engine, nx, ny);
  engine.avisar('escudo', { x: nx, y: ny, roto: broke });
  if (broke) engine.avisar('muro-roto', { x: nx, y: ny });
  if (!broke) turnToFreeDir(engine);
  engine.notify(broke ? 'Escudo: obstáculo roto' : 'Escudo: giro de emergencia');
  engine.emit();
}

// Solo se rompen los muros y obstáculos del medio del mapa; el borde no.
export function breakObstacleAt(engine, x, y) {
  const L = engine.levelState;
  if (x < 0 || y < 0 || x >= L.cols || y >= L.rows) return false;
  if (L.grid[y][x]) {
    L.grid[y][x] = 0;
    return true;
  }
  const temp = L.temps.find(
    (t) => t.state === 'solid' && t.cells.some((c) => c.x === x && c.y === y),
  );
  if (temp) {
    temp.state = 'hidden';
    temp.timer = 0;
    return true;
  }
  const moverIndex = L.movers.findIndex((m) => m.path[m.idx].x === x && m.path[m.idx].y === y);
  if (moverIndex >= 0) {
    L.movers.splice(moverIndex, 1);
    return true;
  }
  return false;
}

function cellBlocked(engine, x, y) {
  const L = engine.levelState;
  if (x < 0 || y < 0 || x >= L.cols || y >= L.rows) return true;
  if (engine.isSolid(x, y)) return true;
  if (engine.hazardCovers(x, y)) return true;
  return L.snake.some((s) => s.x === x && s.y === y);
}

function freeSpaceFrom(engine, x, y) {
  if (cellBlocked(engine, x, y)) return 0;
  const seen = new Set([cellKey(x, y)]);
  const queue = [{ x, y }];
  while (queue.length) {
    const cur = queue.shift();
    for (const d of DIRS) {
      const nx = cur.x + d.x;
      const ny = cur.y + d.y;
      const k = cellKey(nx, ny);
      if (seen.has(k)) continue;
      if (cellBlocked(engine, nx, ny)) continue;
      seen.add(k);
      queue.push({ x: nx, y: ny });
    }
  }
  return seen.size;
}

// Gira hacia la dirección libre con más espacio (nunca 180°).
function turnToFreeDir(engine) {
  const L = engine.levelState;
  const head = L.snake[0];
  let best = null;
  let bestSpace = -1;

  for (const d of DIRS) {
    if (d.x === -L.dir.x && d.y === -L.dir.y) continue;
    const nx = head.x + d.x;
    const ny = head.y + d.y;
    if (cellBlocked(engine, nx, ny)) continue;
    const space = freeSpaceFrom(engine, nx, ny);
    if (space > bestSpace) {
      bestSpace = space;
      best = d;
    }
  }

  if (best) L.dir = { ...best };
}