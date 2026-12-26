// Enseña a rodear sin palabras. Cuatro señales, todas sacadas de `guiaCerco`:
//
//  1. Segmentos fantasma, del color de tu serpiente, donde falta cuerpo.
//  2. El borde de su terreno: línea entera donde ya está cerrado (cuerpo, muro o
//     borde del tablero) y a trazos donde sigue abierto.
//  3. Una luz que da la vuelta por los fantasmas: hay que ir alrededor.
//  4. Con tres huecos o menos, laten y una flecha dice por dónde se escaparía.
//
// Nada de esto es rojo: el rojo es solo de la embestida.
import { T } from './lienzo';

const MARFIL = '#fff6da';
const SOMBRA = '#140b09';
const APAGADO = '#a8917a';
export const POCOS = 3;


/** Flecha de 9 × 8 píxeles que apunta hacia `d`, con contorno para que se lea sobre todo. */
function punta(b, x, y, d, avance, color) {
  const cx = x * T + T / 2 + d.x * avance;
  const cy = y * T + T / 2 + d.y * avance;
  // [a lo largo, medio ancho]: la punta delante y el astil detrás.
  const filas = [[4, 0], [3, 1], [2, 2], [1, 3], [0, 4], [-1, 1], [-2, 1], [-3, 1]];
  const pintar = (tono, e) => {
    b.fillStyle = tono;
    filas.forEach(([q, medio]) => {
      const px = Math.round(cx + d.x * q);
      const py = Math.round(cy + d.y * q);
      const [w, h] = d.x ? [1, medio * 2 + 1] : [medio * 2 + 1, 1];
      b.fillRect(px - (d.x ? 0 : medio) - e, py - (d.x ? medio : 0) - e, w + 2 * e, h + 2 * e);
    });
  };
  pintar(SOMBRA, 1);
  pintar(color, 0);
}

const ladoDe = (g, c) => g.lados.find((l) => !l.cerrado && l.x + l.d.x === c.x && l.y + l.d.y === c.y)?.d;

/** Va sobre el suelo y debajo de la serpiente y del bicho. `color`: el del cuerpo del jugador. */
export function dibujarFantasmas(b, g, centro, { tiempo, quieto = false, color, luz = false, mano = 1, pocos: limite = POCOS }) {
  const camino = [...g.huecos, ...g.esquinas];
  if (!camino.length) return;
  const pocos = g.huecos.length <= limite;
  const late = quieto || Math.floor(tiempo / 160) % 2 === 0;
  // La luz recorre las casillas por orden de ángulo, hacia donde ya gira la serpiente.
  const giro = (c) => Math.atan2(c.y - centro.y, c.x - centro.x) * mano;
  const orden = [...camino].sort((p, q) => giro(p) - giro(q));
  const frente = luz && !quieto && !g.corto ? Math.floor(tiempo / 70) % (orden.length + 4) : -9;
  orden.forEach((c, i) => {
    const x = c.x * T + 2;
    const y = c.y * T + 2;
    const cerca = frente - i;
    const encendida = cerca >= 0 && cerca < 3;
    b.fillStyle = g.corto ? APAGADO : color;
    b.globalAlpha = g.corto ? 0.12 : encendida ? 0.75 : pocos && late ? 0.65 : 0.38;
    b.fillRect(x, y, 12, 12);
    b.globalAlpha = g.corto ? 0.5 : 0.9;
    // Solo las cuatro esquinas del marco: se lee como sitio vacío, no como cuerpo.
    [[0, 0, 4, 1], [0, 0, 1, 4], [8, 0, 4, 1], [11, 0, 1, 4], [0, 11, 4, 1], [0, 8, 1, 4], [8, 11, 4, 1], [11, 8, 1, 4]]
      .forEach(([a, q, w, h]) => b.fillRect(x + a, y + q, w, h));
    b.globalAlpha = 1;
  });
  if (pocos) g.huecos.forEach((c) => { const d = ladoDe(g, c); if (d) punta(b, c.x, c.y, d, late ? 1 : 0, MARFIL); });
}

/** Va encima de la serpiente. */
export function dibujarBorde(b, g) {
  const barra = (l, desde, largo, grosor, color) => {
    b.fillStyle = color;
    const x = l.x * T + (l.d.x > 0 ? T : 0);
    const y = l.y * T + (l.d.y > 0 ? T : 0);
    if (l.d.x) b.fillRect(x - grosor / 2, l.y * T + desde, grosor, largo);
    else b.fillRect(l.x * T + desde, y - grosor / 2, largo, grosor);
  };
  const cerrados = g.lados.filter((l) => l.cerrado);
  cerrados.forEach((l) => barra(l, -2, T + 4, 4, SOMBRA));
  cerrados.forEach((l) => barra(l, -1, T + 2, 2, MARFIL));
  b.globalAlpha = 0.55;
  g.lados.filter((l) => !l.cerrado).forEach((l) => { barra(l, 2, 4, 2, MARFIL); barra(l, 10, 4, 2, MARFIL); });
  b.globalAlpha = 1;
}

/** Se acaba de escapar: por dónde lo hizo. `parte` va de 0 a 1. */
export function dibujarFuga(b, fuga, parte) {
  b.globalAlpha = Math.max(0, 1 - parte * parte);
  fuga.forEach(({ x, y, d }) => { punta(b, x, y, d, Math.round(parte * 10), MARFIL); punta(b, x, y, d, Math.round(parte * 10) - 5, MARFIL); });
  b.globalAlpha = 1;
}

/** Primero hay que crecer: un marco que late alrededor de cada manzana. */
export function dibujarPideComida(b, manzanas, tiempo, quieto) {
  const r = quieto ? 9 : 8 + Math.floor(tiempo / 140) % 4;
  manzanas.forEach((c) => {
    const x = c.x * T + T / 2;
    const y = c.y * T + T / 2;
    [[SOMBRA, 1], [MARFIL, 0]].forEach(([color, e]) => {
      b.fillStyle = color;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sy]) => {
        b.fillRect(x + sx * r - (sx > 0 ? 5 : 0) - e, y + sy * r - 1 - e, 5 + 2 * e, 2 + 2 * e);
        b.fillRect(x + sx * r - 1 - e, y + sy * r - (sy > 0 ? 5 : 0) - e, 2 + 2 * e, 5 + 2 * e);
      });
    });
  });
}

/** Lo que queda de ocasión: doce puntos en fila sobre su lomo, para no pisar los fantasmas. */
export function dibujarTiempo(b, cx, cy, queda, puntos = 12) {
  const x0 = Math.round(cx - puntos * 2);
  b.fillStyle = SOMBRA;
  b.fillRect(x0 - 1, cy - 1, puntos * 4 + 1, 5);
  for (let i = 0; i < puntos; i += 1) {
    b.fillStyle = i / puntos < queda ? MARFIL : '#5a3a28';
    b.fillRect(x0 + i * 4, cy, 3, 3);
  }
}

/** Hacia qué lado gira ya la cabeza alrededor del bicho: +1 o −1. */
export function manoDe(cabeza, dir, centro) {
  return (cabeza.x - centro.x) * dir.y - (cabeza.y - centro.y) * dir.x >= 0 ? 1 : -1;
}
