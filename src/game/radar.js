// Ruta del radar: BFS recalculado en cada tick desde la cabeza.
// Nivel I: ruta hasta la salida (o hasta la manzana si la trampilla sigue cerrada).
// Nivel II: añade la ruta hasta la manzana más cercana.
// Nivel III: evita las casillas que el derrumbe cubrirá antes de llegar.

import { CONFIG } from './config';

const DIRS = [
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 1, y: 0 },
];

const cellKey = (x, y) => `${x},${y}`;

export function compute(engine) {
  const L = engine.levelState;
  if (!L || L.rest) return null;
  const lvl = engine.cardLvl('radar');
  if (!lvl) return null;

  const avoidFuture = lvl >= CONFIG.radar.avoidFromLevel;
  const isApple = (x, y) => L.apples.some((a) => a.x === x && a.y === y);

  const toExit = L.exitUnlocked
    ? bfs(engine, (x, y) => x === L.exit.x && y === L.exit.y, avoidFuture)
    : null;
  const toApple = bfs(engine, isApple, avoidFuture);

  return {
    main: toExit || toApple,
    toExit: !!toExit,
    apple: toExit && lvl >= 2 ? toApple : null,
    glow: lvl >= 3,
  };
}

export function bfs(engine, isGoal, avoidFuture) {
  const L = engine.levelState;
  const head = L.snake[0];
  const startKey = cellKey(head.x, head.y);
  const body = new Set(L.snake.slice(0, -1).map((s) => cellKey(s.x, s.y)));
  const dist = new Map([[startKey, 0]]);
  const from = new Map();
  const queue = [{ x: head.x, y: head.y }];
  const step = Math.max(1, engine.hazardInterval());
  let goal = null;

  while (queue.length && !goal) {
    const cur = queue.shift();
    const d = dist.get(cellKey(cur.x, cur.y));
    if (d > 0 && isGoal(cur.x, cur.y)) {
      goal = cur;
      break;
    }
    for (const delta of DIRS) {
      const nx = cur.x + delta.x;
      const ny = cur.y + delta.y;
      const k = cellKey(nx, ny);
      if (dist.has(k)) continue;
      if (nx < 0 || ny < 0 || nx >= L.cols || ny >= L.rows) continue;
      if (L.grid[ny][nx]) continue;
      if (engine.isSolid(nx, ny)) continue;
      if (body.has(k)) continue;
      if (engine.hazardCovers(nx, ny)) continue;
      if (avoidFuture && engine.hazardRowsLeft(nx, ny) * step < d + 1) continue;
      dist.set(k, d + 1);
      from.set(k, cur);
      queue.push({ x: nx, y: ny });
    }
  }

  if (!goal) return null;
  const path = [];
  let cursor = goal;
  while (cursor) {
    const k = cellKey(cursor.x, cursor.y);
    if (k === startKey) break;
    path.unshift({ x: cursor.x, y: cursor.y });
    cursor = from.get(k);
  }
  return path.length ? path : null;
}
