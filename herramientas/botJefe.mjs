// Bot para el encuentro con Hondón. Ve los avisos con retraso y se despista: sirve
// para medir y comparar ajustes, no para predecir cómo le irá a una persona.
import { HONDON, zonaDe } from '../src/game/encuentros/hondon.js';

const VECINOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const TOPE = 9 + HONDON.cerco;
const clave = (x, y) => y * 100 + x;

/**
 * @param {() => number} azar  Propio del bot.
 * @param {number} [o.reaccion]  Pasos que tarda en enterarse de un cambio.
 * @param {boolean} [o.rodea]    Si intenta cercarlo cuando está mareado.
 * @returns {(motor) => {x, y}|null}  Dirección para este paso.
 */
export function crearBotJefe(azar, { reaccion = 3, despiste = 0.05, rodea = true } = {}) {
  let estado = '';
  let desde = 0;
  let plan = null;

  // Pasos hasta cada casilla con el cuerpo liberándose. `evita(x, y, pasos)` veta.
  function explorar(m, evita, x0, y0) {
    const L = m.levelState;
    const cuerpo = new Map();
    L.snake.forEach((s, i) => cuerpo.set(clave(s.x, s.y), L.snake.length - i));
    const cola = [{ x: x0, y: y0, d: 0, previo: null }];
    const dist = new Map([[clave(x0, y0), cola[0]]]);
    for (let i = 0; i < cola.length; i += 1) {
      const a = cola[i];
      for (const [dx, dy] of VECINOS) {
        const x = a.x + dx;
        const y = a.y + dy;
        const k = clave(x, y);
        if (i === 0 && dx === -L.dir.x && dy === -L.dir.y) continue;
        if (dist.has(k) || m.isSolid(x, y) || (cuerpo.get(k) || 0) > a.d + 1 || evita(x, y, a.d + 1)) continue;
        const n = { x, y, d: a.d + 1, previo: a };
        dist.set(k, n);
        cola.push(n);
      }
    }
    return { dist, total: cola.length };
  }

  const camino = (n) => {
    const r = [];
    for (let c = n; c.previo; c = c.previo) r.unshift({ x: c.x, y: c.y });
    return r;
  };

  function anillo(j, r) {
    const p = [];
    for (let i = -r; i < r; i += 1) p.push([i, -r]);
    for (let i = -r; i < r; i += 1) p.push([r, i]);
    for (let i = r; i > -r; i -= 1) p.push([i, r]);
    for (let i = r; i > -r; i -= 1) p.push([-r, i]);
    return p.map(([a, b]) => ({ x: j.x + a, y: j.y + b }));
  }

  // Recorre un anillo a su alrededor y se queda con el que antes lo cierra.
  function planear(m, quedan) {
    const L = m.levelState;
    const j = L.jefe;
    const muro = (x, y) => x < 0 || y < 0 || x >= L.cols || y >= L.rows || Boolean(L.grid[y][x]);
    let mejor = null;
    for (const r of [2, 3]) {
      const vuelta = anillo(j, r);
      const { dist } = explorar(m, (x, y) => Math.max(Math.abs(x - j.x), Math.abs(y - j.y)) < r, L.snake[0].x, L.snake[0].y);
      for (let i = 0; i < vuelta.length; i += 1) {
        const entrada = dist.get(clave(vuelta[i].x, vuelta[i].y));
        if (!entrada || entrada.d > quedan) continue;
        for (const s of [1, -1]) {
          const ruta = camino(entrada);
          for (let q = 1; q < vuelta.length; q += 1) ruta.push(vuelta[(i + s * q + vuelta.length * 2) % vuelta.length]);
          let snake = L.snake.map((c) => ({ x: c.x, y: c.y }));
          let dir = L.dir;
          for (let t = 0; t < ruta.length && t < quedan && (!mejor || t + 1 < mejor.t); t += 1) {
            const c = ruta[t];
            const d = { x: c.x - snake[0].x, y: c.y - snake[0].y };
            if ((d.x === -dir.x && d.y === -dir.y) || m.isSolid(c.x, c.y)) break;
            if (snake.slice(0, -1).some((o) => o.x === c.x && o.y === c.y)) break;
            const come = L.apples.some((a) => a.x === c.x && a.y === c.y);
            snake = [{ x: c.x, y: c.y }, ...(come ? snake : snake.slice(0, -1))];
            dir = d;
            if (t + 1 < entrada.d && t % 3) continue;
            if (zonaDe({ snake, muro }, j, TOPE).length <= TOPE) {
              mejor = { t: t + 1, ruta: ruta.slice(0, t + 1) };
              break;
            }
          }
        }
      }
    }
    return mejor;
  }

  return function decidir(m) {
    const L = m.levelState;
    const j = L.jefe;
    const h = L.snake[0];
    const hacia = (n) => ({ x: n.x - h.x, y: n.y - h.y });
    if (j.estado !== estado) {
      estado = j.estado;
      desde = L.tick;
      plan = null;
    }
    if (L.exitUnlocked) {
      const salida = explorar(m, () => false, h.x, h.y).dist.get(clave(L.exit.x, L.exit.y));
      if (salida?.previo) return hacia(camino(salida)[0]);
    }
    if (azar() < despiste) return null;
    const enterado = L.tick - desde >= reaccion;

    if (rodea && enterado && j.estado === 'aturdido') {
      plan ||= planear(m, j.dura - j.t);
      const c = plan?.ruta.shift();
      if (c && Math.abs(c.x - h.x) + Math.abs(c.y - h.y) === 1) return hacia(c);
      plan = null;
    }

    const malo = new Set(enterado ? j.carril.map((c) => clave(c.x, c.y)) : []);
    const queda = j.estado === 'aviso' ? j.dura - j.t : 0;
    const evita = (x, y, t) => (malo.has(clave(x, y)) && t >= queda - 1)
      || (j.estado === 'asomar' && j.t + t >= j.dura - 1 && Math.abs(x - j.x) <= 1 && Math.abs(y - j.y) <= 1);
    const { dist } = explorar(m, evita, h.x, h.y);
    let meta = null;
    if (malo.has(clave(h.x, h.y))) {
      for (const e of dist.values()) if (e.previo && !malo.has(clave(e.x, e.y)) && (!meta || e.d < meta.d)) meta = e;
    }
    if (!meta) {
      for (const a of L.apples) {
        const e = dist.get(clave(a.x, a.y));
        if (e?.previo && (!meta || e.d < meta.d) && (e.d > 25 || explorar(m, evita, a.x, a.y).total > L.snake.length)) meta = e;
      }
    }
    if (meta) return hacia(camino(meta)[0]);

    let mejor = null;
    for (const [dx, dy] of VECINOS) {
      const x = h.x + dx;
      const y = h.y + dy;
      if (dx === -L.dir.x && dy === -L.dir.y) continue;
      if (m.isSolid(x, y) || L.snake.slice(0, -1).some((s) => s.x === x && s.y === y)) continue;
      const { total } = explorar(m, evita, x, y);
      if (!mejor || total > mejor.total) mejor = { x: dx, y: dy, total };
    }
    return mejor;
  };
}
