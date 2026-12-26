// Piezas comunes del dibujo: lienzos pequeños que se pintan UNA vez y se guardan.
// Todo el arte del tablero sale de aquí: texto (cada letra, un píxel) o código.

export const T = 16; // píxeles del búfer por casilla

const guardados = new Map();

export function nuevoLienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** Imagen dibujada con `pintar(poner, ctx)` la primera vez que se pide. */
export function pieza(clave, w, h, pintar) {
  const ya = guardados.get(clave);
  if (ya) return ya;
  const c = nuevoLienzo(w, h);
  const x = c.getContext('2d');
  pintar((color, px, py, pw = 1, ph = 1) => { x.fillStyle = color; x.fillRect(px, py, pw, ph); }, x);
  guardados.set(clave, c);
  return c;
}

/** Imagen a partir de filas de texto. '.' y lo que no esté en la paleta, transparente. */
export function deTexto(clave, filas, paleta, escala = 1) {
  return pieza(clave, filas[0].length * escala, filas.length * escala, (poner) => {
    filas.forEach((fila, y) => {
      for (let x = 0; x < fila.length; x += 1) {
        const color = paleta[fila[x]];
        if (color) poner(color, x * escala, y * escala, escala, escala);
      }
    });
  });
}

/** Completa un dibujo simétrico a partir de su mitad de arriba. */
export const espejo = (mitad) => [...mitad, ...[...mitad].reverse()];

/** Número fijo entre 0 y 1 para una casilla: el adorno nunca parpadea. */
export function ruido(x, y, n = 0) {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(n + 13, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Ruido suave: agrupa los adornos en manchas en vez de repartirlos por igual. */
export function mancha(x, y, n = 0, paso = 5) {
  const gx = Math.floor(x / paso);
  const gy = Math.floor(y / paso);
  const s = (v) => v * v * (3 - 2 * v);
  const fx = s(x / paso - gx);
  const fy = s(y / paso - gy);
  const a = ruido(gx, gy, n) * (1 - fx) + ruido(gx + 1, gy, n) * fx;
  const b = ruido(gx, gy + 1, n) * (1 - fx) + ruido(gx + 1, gy + 1, n) * fx;
  return a * (1 - fy) + b * fy;
}

export const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** Halo por escalones (sin degradado continuo), centrado en cx, cy. */
export function halo(b, cx, cy, radio, color, fuerza) {
  const r = Math.round(radio);
  const img = pieza(`halo:${color}:${r}`, r * 2, r * 2, (_, x) => {
    const datos = x.createImageData(r * 2, r * 2);
    const [cr, cg, cb] = rgb(color);
    for (let j = 0; j < r * 2; j += 1) {
      for (let i = 0; i < r * 2; i += 1) {
        const d = Math.hypot(i + 0.5 - r, j + 0.5 - r) / r;
        const a = d < 0.38 ? 0.62 : d < 0.68 ? 0.34 : d < 1 ? 0.14 : 0;
        datos.data.set([cr, cg, cb, a * 255], (j * r * 2 + i) * 4);
      }
    }
    x.putImageData(datos, 0, 0);
  });
  b.globalAlpha = Math.max(0, Math.min(1, fuerza));
  b.drawImage(img, Math.round(cx) - r, Math.round(cy) - r);
  b.globalAlpha = 1;
}
