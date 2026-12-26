// La serpiente: cuerpo continuo que sigue su recorrido real.
//
// El motor avanza por casillas enteras; aquí solo se reparte el movimiento entre
// dos pasos. El recorrido va de la cabeza (a medio camino entre dos casillas) a la
// punta de la cola, pasando por el centro de cada casilla ocupada. Las casillas
// llenas usan dibujos ya hechos (recto o curva); la cola se afina con discos y las
// marcas del lomo resbalan con el cuerpo.

import { coloresDe } from '../aspectos';
import { T, espejo, deTexto, nuevoLienzo, pieza } from './lienzo';

const RADIO = 7; // medio grosor, contorno incluido
const DESTELLO = '#fff6da';

// Cabeza desde arriba mirando a la derecha: mitad superior, la otra es su espejo.
const CABEZA = espejo([
  '.....KKKKKK.........',
  '...KKllllccKKK......',
  '..KlllcccccccsKK....',
  '.KccKKKKKcccccssKK..',
  '.KcKyyybyKccccccsK..',
  'KccKyWybyKccccccnsK.',
  'KcrccKKKKccccccccccK',
  'KrrrcccccrrccccccccK',
  'KrrrrcccrrrrcccccccK',
]);

function paletaDe(aspecto, destello) {
  const c = coloresDe(aspecto);
  const p = { K: c.contorno, l: c.brillo, c: c.cabeza, s: c.cuerpo, r: c.rombo, n: c.contorno, y: c.ojo || '#ffd24a', W: '#ffffff', b: '#0b1113' };
  if (destello) Object.keys(p).forEach((k) => { p[k] = DESTELLO; });
  return p;
}

function cabeza(aspecto, gesto) {
  const p = paletaDe(aspecto, gesto === 'destello');
  if (gesto === 'parpadeo') Object.assign(p, { y: p.c, W: p.c, b: p.c });
  if (gesto !== 'boca' && gesto !== 'muerta') return deTexto(`cabeza:${aspecto}:${gesto}`, CABEZA, p);
  return pieza(`cabeza:${aspecto}:${gesto}`, 20, 18, (poner, x) => {
    x.drawImage(deTexto(`cabeza:${aspecto}:normal`, CABEZA, p), 0, 0);
    if (gesto === 'muerta') { // ojos en aspa
      [3, 12].forEach((y) => { poner(p.c, 4, y + 1, 5, 2); poner(p.b, 4, y, 2, 1); poner(p.b, 7, y, 2, 1); poner(p.b, 5, y + 1, 3, 1); poner(p.b, 4, y + 2, 2, 1); poner(p.b, 7, y + 2, 2, 1); });
      return;
    }
    // Boca abierta: cuña que llega hasta media cabeza.
    for (let i = 0; i < 8; i += 1) {
      const alto = 1 + Math.floor(i * 0.62);
      poner(p.K, 12 + i, 8 - alto, 1, 2 + alto * 2);
      poner(i > 5 ? '#2a0a0a' : '#7a1f1a', 12 + i, 9 - alto, 1, alto * 2);
    }
    x.clearRect(18, 5, 2, 8);
    poner('#fff6da', 16, 5, 2, 2); poner('#fff6da', 16, 11, 2, 2);
  });
}

// Tono de un punto del cuerpo según hacia dónde mira. Luz arriba a la izquierda.
function tono(c, dx, dy) {
  const d = Math.hypot(dx, dy);
  if (d >= RADIO) return null;
  if (d >= RADIO - 1.1) return c.contorno;
  const luz = -(dx * 0.5 + dy * 0.85) / (RADIO - 1);
  return luz > 0.52 ? c.cabeza : luz < -0.42 ? c.cola : c.cuerpo;
}

/** Tramo de una casilla. `a` y `b`: lados por los que entra y sale (n, s, o, e). */
function tramo(aspecto, a, b, liso) {
  const lados = [a, b].sort().join('');
  return pieza(`tramo:${liso || aspecto}:${lados}`, T, T, (poner) => {
    const c = coloresDe(aspecto);
    const recto = { eo: 'h', ns: 'v' }[lados];
    const ex = lados.includes('e') ? T : 0;
    const ey = lados.includes('s') ? T : 0;
    for (let y = 0; y < T; y += 1) {
      for (let x = 0; x < T; x += 1) {
        let dx = recto === 'h' ? 0 : x + 0.5 - 8;
        let dy = recto === 'v' ? 0 : y + 0.5 - 8;
        if (!recto) { // cuarto de vuelta alrededor de la esquina interior
          const vx = x + 0.5 - ex;
          const vy = y + 0.5 - ey;
          const d = Math.hypot(vx, vy) || 1;
          dx = (vx / d) * (d - 8);
          dy = (vy / d) * (d - 8);
        }
        const color = tono(c, dx, dy);
        if (color) poner(liso || color, x, y);
      }
    }
  });
}

function disco(color, r) {
  const n = Math.ceil(r);
  return pieza(`disco:${color}:${r}`, n * 2, n * 2, (poner) => {
    for (let y = 0; y < n * 2; y += 1) for (let x = 0; x < n * 2; x += 1) if (Math.hypot(x + 0.5 - n, y + 0.5 - n) < r) poner(color, x, y);
  });
}

const estampar = (b, img, x, y) => b.drawImage(img, Math.round(x) - img.width / 2, Math.round(y) - img.height / 2);

function marca(aspecto, grande) {
  const c = coloresDe(aspecto);
  return pieza(`marca:${aspecto}:${grande}`, 8, 8, (p) => {
    if (!grande) { p(c.cola, 2, 3, 4, 2); p(c.cola, 3, 2, 2, 4); return; }
    p(c.contorno, 3, 0, 2, 8); p(c.contorno, 0, 3, 8, 2); p(c.contorno, 2, 1, 4, 6); p(c.contorno, 1, 2, 6, 4);
    p(c.rombo, 3, 1, 2, 6); p(c.rombo, 1, 3, 6, 2); p(c.rombo, 2, 2, 4, 4);
    p(c.brillo, 3, 2, 2, 1); p(c.brillo, 2, 3, 1, 1);
  });
}

// ------------------------------------------------------------------ recorrido
const juntas = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const lado = (de, a) => (a.x > de.x ? 'e' : a.x < de.x ? 'o' : a.y > de.y ? 's' : 'n');
const centro = (c) => ({ x: c.x * T + 8, y: c.y * T + 8 });
const entre = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });

/** Puntos por los que pasa el cuerpo, de la cabeza a la punta de la cola. */
export function recorrido(L, t) {
  const celdas = L.snake.filter((c, i) => !i || c.x !== L.snake[i - 1].x || c.y !== L.snake[i - 1].y);
  const previa = L.prevSnake?.length ? L.prevSnake : L.snake;
  const ini = previa[0];
  const cabezaEn = juntas(ini, celdas[0]) ? entre(centro(ini), centro(celdas[0]), t) : centro(celdas[0]);
  const fin = celdas[celdas.length - 1];
  const cola = previa[L.snake.length - 1];
  const punta = cola && juntas(cola, fin) ? entre(centro(cola), centro(fin), t) : centro(fin);
  return { celdas, cabeza: cabezaEn, puntos: [cabezaEn, ...celdas.slice(1).map(centro), punta] };
}

/** Punto a `s` píxeles de la cabeza, con las esquinas redondeadas. */
function lector(puntos) {
  const largos = [0];
  for (let i = 1; i < puntos.length; i += 1) {
    const d = Math.abs(puntos[i].x - puntos[i - 1].x) + Math.abs(puntos[i].y - puntos[i - 1].y);
    largos.push(largos[i - 1] + (d > T * 1.5 ? 0 : d)); // un salto (Túnel) no ocupa cuerpo
  }
  const total = largos[largos.length - 1];
  const recto = (s, i) => {
    const tramoL = largos[i + 1] - largos[i];
    return tramoL ? entre(puntos[i], puntos[i + 1], (s - largos[i]) / tramoL) : puntos[i + 1];
  };
  const punto = (s) => {
    const v = Math.max(0, Math.min(total, s));
    let i = 0;
    while (i < puntos.length - 2 && largos[i + 1] < v) i += 1;
    const cerca = v - largos[i] < 8 ? i : largos[i + 1] - v < 8 ? i + 1 : -1;
    if (cerca > 0 && cerca < puntos.length - 1) {
      const m = largos[cerca];
      if (m - 8 >= largos[cerca - 1] && m + 8 <= largos[cerca + 1]) {
        const a = recto(m - 8, cerca - 1);
        const c = recto(m + 8, cerca);
        const u = (v - m + 8) / 16;
        return entre(entre(a, puntos[cerca], u), entre(puntos[cerca], c, u), u);
      }
    }
    return recto(v, i);
  };
  return { total, punto };
}

let capa = null; // para la sombra: se pinta opaca y se vuelca una sola vez

/**
 * @param t        avance entre casillas (0 a 1)
 * @param opciones { aspecto, destello, gesto, lengua, bultos: [distancias en px] }
 */
export function dibujarSerpiente(b, L, t, opciones) {
  const { aspecto, destello, gesto = 'normal', lengua = 0, bultos = [] } = opciones;
  const c = coloresDe(aspecto);
  const { celdas, cabeza: en, puntos } = recorrido(L, t);
  const { total, punto } = lector(puntos);
  const n = celdas.length;

  const llenas = (x, liso) => {
    for (let i = n - 3; i >= 1; i -= 1) {
      const antes = celdas[i - 1];
      const despues = celdas[i + 1];
      const ja = juntas(celdas[i], antes);
      const jb = juntas(celdas[i], despues);
      if (ja && jb) x.drawImage(tramo(aspecto, lado(celdas[i], antes), lado(celdas[i], despues), liso), celdas[i].x * T, celdas[i].y * T);
      else { const p = centro(celdas[i]); estampar(x, disco(liso || c.contorno, RADIO), p.x, p.y); if (!liso) estampar(x, disco(c.cuerpo, RADIO - 1), p.x, p.y); }
    }
    // Cuello: lo que la cabeza ya ha entrado en su casilla nueva.
    const largo = Math.floor(t * T - 8);
    if (n > 3 && largo > 0 && juntas(celdas[0], celdas[1])) {
      const l = lado(celdas[0], celdas[1]);
      const img = tramo(aspecto, l, { e: 'o', o: 'e', n: 's', s: 'n' }[l], liso);
      const ox = l === 'e' ? T - largo : 0;
      const oy = l === 's' ? T - largo : 0;
      const w = l === 'e' || l === 'o' ? largo : T;
      const h = l === 'n' || l === 's' ? largo : T;
      x.drawImage(img, ox, oy, w, h, celdas[0].x * T + ox, celdas[0].y * T + oy, w, h);
    }
  };
  // Cola: discos cada vez menores hasta la punta.
  const desde = n > 3 ? Math.max(0, total - T * (1 - t) - T * 1.5) : 0;
  const grosor = (s) => Math.max(1.5, Math.min(RADIO, Math.round((1.5 + (total - s) * 0.26) * 2) / 2));
  const cola = (x, color, menos, ox = 0, oy = 0) => {
    for (let s = total; s >= desde; s -= 2) {
      const r = grosor(s) - menos;
      if (r < 1) continue;
      const p = punto(s);
      estampar(x, disco(color, r), p.x + ox * (r / RADIO), p.y + oy * (r / RADIO));
    }
  };

  if (!capa) capa = nuevoLienzo(b.canvas.width, b.canvas.height);
  if (capa.width !== b.canvas.width) { capa.width = b.canvas.width; capa.height = b.canvas.height; }
  const x = capa.getContext('2d');
  x.clearRect(0, 0, capa.width, capa.height);
  llenas(x, '#000000');
  cola(x, '#000000', 0);
  estampar(x, disco('#000000', 8), en.x, en.y);
  b.globalAlpha = 0.36;
  b.drawImage(capa, 1, 3);
  b.globalAlpha = 1;

  const liso = destello ? DESTELLO : null;
  cola(b, liso || c.contorno, 0);
  if (!liso) { cola(b, c.cola, 1); cola(b, c.cuerpo, 1.5, -0.6, -1); cola(b, c.cabeza, 4, -1.4, -2.6); }
  llenas(b, liso);

  if (!liso) {
    for (let k = 0, s = 18; s < total - 12; k += 1, s += 12) {
      const p = punto(s);
      estampar(b, marca(aspecto, k % 2 === 0), p.x, p.y);
    }
  }
  // Lo que acaba de tragar viaja hacia la cola.
  bultos.forEach((s) => {
    if (s <= 6 || s >= total - 14) return;
    const p = punto(s);
    estampar(b, disco(c.contorno, 9), p.x, p.y);
    estampar(b, disco(c.cuerpo, 8), p.x, p.y);
    estampar(b, disco(c.cabeza, 5), p.x - 1, p.y - 2);
    estampar(b, marca(aspecto, true), p.x, p.y);
  });

  const d = L.dir;
  b.save();
  b.translate(Math.round(en.x), Math.round(en.y));
  b.rotate(d.x === 1 ? 0 : d.x === -1 ? Math.PI : d.y === 1 ? Math.PI / 2 : -Math.PI / 2);
  if (lengua > 0 && !liso) {
    b.fillStyle = '#ff6f8a';
    b.fillRect(9, -1, 2 + lengua, 2);
    if (lengua > 2) { b.fillRect(10 + lengua, -3, 2, 2); b.fillRect(10 + lengua, 1, 2, 2); }
  }
  b.drawImage(cabeza(aspecto, liso ? 'destello' : gesto), -10, -9);
  b.restore();
  return { cabeza: en, punto, total };
}
