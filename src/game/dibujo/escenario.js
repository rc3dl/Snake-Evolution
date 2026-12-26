// El lugar: suelo, muros, adornos, luz, derrumbe y objetos de cada bioma.
//
// El arte son láminas PNG de 16 px por casilla (src/assets/tablero, con su guía en
// docs/evolucion/TABLERO.md). Todo lo inmóvil se compone una vez por nivel; en cada
// fotograma solo se copian imágenes ya hechas.

import { BIOMAS } from '../biomas';
import { T, mancha, nuevoLienzo, pieza, ruido } from './lienzo';
import pradera from '@/assets/tablero/bioma-pradera.png';
import raigambre from '@/assets/tablero/bioma-raigambre.png';
import cisterna from '@/assets/tablero/bioma-cisterna.png';
import osario from '@/assets/tablero/bioma-osario.png';
import fragua from '@/assets/tablero/bioma-fragua.png';
import refugio from '@/assets/tablero/bioma-refugio.png';
import luzPradera from '@/assets/tablero/luz-pradera.png';
import luzRaigambre from '@/assets/tablero/luz-raigambre.png';
import luzCisterna from '@/assets/tablero/luz-cisterna.png';
import luzOsario from '@/assets/tablero/luz-osario.png';
import luzFragua from '@/assets/tablero/luz-fragua.png';
import luzRefugio from '@/assets/tablero/luz-refugio.png';
import mantoPradera from '@/assets/tablero/manto-pradera.png';
import mantoRaigambre from '@/assets/tablero/manto-raigambre.png';
import mantoCisterna from '@/assets/tablero/manto-cisterna.png';
import mantoOsario from '@/assets/tablero/manto-osario.png';
import mantoFragua from '@/assets/tablero/manto-fragua.png';
import objetos from '@/assets/tablero/objetos.png';
import metaObjetos from '@/assets/tablero/objetos.json';

export const LAMINAS = {
  pradera: { atlas: pradera, luz: luzPradera, manto: mantoPradera },
  raigambre: { atlas: raigambre, luz: luzRaigambre, manto: mantoRaigambre },
  cisterna: { atlas: cisterna, luz: luzCisterna, manto: mantoCisterna },
  osario: { atlas: osario, luz: luzOsario, manto: mantoOsario },
  fragua: { atlas: fragua, luz: luzFragua, manto: mantoFragua },
  refugio: { atlas: refugio, luz: luzRefugio },
};

const FASES = 4; // fotogramas de adornos y lava
const MS_ADORNO = 220;
const MS_LAVA = 260;

// ------------------------------------------------------------------ imágenes
const imagenes = new Map();

/** La imagen, o null si todavía no está lista. */
function imagen(url) {
  let im = imagenes.get(url);
  if (!im) {
    im = new Image();
    im.src = url;
    imagenes.set(url, im);
  }
  return im.complete && im.naturalWidth ? im : null;
}

// Se piden al abrir la aplicación: cuando se pulsa «Jugar» ya están.
if (typeof Image !== 'undefined') {
  [objetos, ...Object.values(LAMINAS).flatMap((l) => Object.values(l))].forEach(imagen);
}

const listo = (id) => Object.values(LAMINAS[id]).every(imagen);

/** Objeto animado (objetos.json). `desde`: instante en que empezó, si no se repite. */
export function dibujarObjeto(b, nombre, x, y, tiempo = 0, desde = null) {
  const lamina = imagen(objetos);
  if (!lamina) return;
  const m = metaObjetos.animaciones[nombre];
  const f = m.ms ? Math.floor((tiempo - (desde || 0)) / m.ms) : 0;
  b.drawImage(lamina, (desde === null ? f % m.fotogramas : Math.min(m.fotogramas - 1, f)) * T, m.y, T, T, x, y, T, T);
}

export const duracion = (nombre) => metaObjetos.animaciones[nombre].fotogramas * metaObjetos.animaciones[nombre].ms;

// ------------------------------------------------------------------ escena
// Los adornos se apoyan en muros y bordes; el centro queda despejado para jugar.
function repartir(L, id) {
  const muro = (x, y) => Boolean(L.grid[y]?.[x]);
  const libre = (x, y) => x >= 0 && y >= 0 && x < L.cols && y < L.rows && !muro(x, y) && !(x === L.exit?.x && y === L.exit?.y)
    && !(L.items || []).some((i) => Math.abs(i.x - x) < 2 && Math.abs(i.y - y) < 2);
  // Un emblema de 3×3 por nivel, en el hueco más cercano al centro.
  let sello = null;
  let mejor = Infinity;
  for (let y = 1; y < L.rows - 3; y += 1) {
    for (let x = 1; x < L.cols - 3; x += 1) {
      let cabe = true;
      for (let k = 0; k < 9 && cabe; k += 1) cabe = libre(x + (k % 3), y + Math.floor(k / 3));
      const d = Math.abs(x + 1.5 - L.cols / 2) + Math.abs(y + 1.5 - L.rows / 2) + ruido(x, y, L.n) * 4;
      if (cabe && d < mejor) { mejor = d; sello = { x, y }; }
    }
  }
  const adornos = [];
  for (let y = 0; y < L.rows; y += 1) {
    for (let x = 0; x < L.cols; x += 1) {
      if (!libre(x, y)) continue;
      if (sello && x >= sello.x && x < sello.x + 3 && y >= sello.y && y < sello.y + 3) continue;
      const borde = Math.min(x, y, L.cols - 1 - x, L.rows - 1 - y) < 2;
      if (id === 'refugio' && Math.min(x, y, L.cols - 1 - x, L.rows - 1 - y) > 0) continue; // faroles solo contra la pared
      const junto = muro(x, y - 1) || muro(x - 1, y) || muro(x + 1, y);
      if (ruido(x, y, L.n) < (junto ? 0.16 : borde ? 0.15 : 0.03)) adornos.push({ x, y, tipo: Math.floor(ruido(x, y, 5) * 3), fase: Math.floor(ruido(x, y, 9) * FASES) });
    }
  }
  return { sello, adornos };
}

const VARIANTE = [0.55, 0.8, 0.9, 1]; // la losa lisa es la más frecuente

function pintarSuelo(L, id, atlas, fase, { sello, adornos }) {
  const c = nuevoLienzo(L.cols * T, L.rows * T);
  const s = c.getContext('2d');
  const poner = (col, fila, x, y, n = 1) => s.drawImage(atlas, col * T, fila * T, T * n, T * n, x * T, y * T, T * n, T * n);
  for (let y = 0; y < L.rows; y += 1) {
    for (let x = 0; x < L.cols; x += 1) {
      const tono = (x + y) % 2;
      const v = ruido(x, y, L.n + 20);
      poner(tono * 4 + VARIANTE.findIndex((k) => v < k), 0, x, y);
      if (id !== 'refugio' && mancha(x, y, L.n, 4) > 0.6) poner(8 + Math.floor(ruido(x, y, 2) * 4), 3 + tono, x, y);
    }
  }
  if (sello) poner(4, 3, sello.x, sello.y, 3);
  adornos.forEach((a) => poner((fase + a.fase) % FASES, 3 + a.tipo, a.x, a.y));
  return c;
}

function pintarMuros(L, atlas, luz) {
  const w = L.cols * T;
  const h = L.rows * T;
  const c = nuevoLienzo(w, h);
  const m = c.getContext('2d');
  const hay = (x, y) => Boolean(L.grid[y]?.[x]);
  const todos = [];
  for (let y = 0; y < L.rows; y += 1) for (let x = 0; x < L.cols; x += 1) if (hay(x, y)) todos.push([x, y]);
  m.fillStyle = 'rgba(3, 5, 6, 0.42)';
  todos.forEach(([x, y]) => {
    if (!hay(x, y + 1)) m.fillRect(x * T + 1, (y + 1) * T, T, 4);
    if (!hay(x + 1, y)) m.fillRect((x + 1) * T, y * T + 4, 2, hay(x, y + 1) ? T : T - 4);
  });
  todos.forEach(([x, y]) => {
    const [n, e, a, o] = [hay(x, y - 1), hay(x + 1, y), hay(x, y + 1), hay(x - 1, y)];
    m.clearRect(x * T, y * T, T, T);
    m.drawImage(atlas, (n + e * 2 + a * 4 + o * 8) * T, (ruido(x, y, 4) < 0.4 ? 2 : 1) * T, T, T, x * T, y * T, T, T);
    [[n && o, -1, -1], [n && e, 1, -1], [a && e, 1, 1], [a && o, -1, 1]].forEach(([esquina, dx, dy], i) => {
      if (esquina && !hay(x + dx, y + dy)) m.drawImage(atlas, (8 + i) * T, 0, T, T, x * T, y * T, T, T);
    });
  });
  m.drawImage(luz, (luz.width - w) / 2, (luz.height - h) / 2, w, h, 0, 0, w, h);
  return c;
}

function huella(L) {
  let h = 7;
  for (let y = 0; y < L.rows; y += 1) for (let x = 0; x < L.cols; x += 1) h = (Math.imul(h, 31) + L.grid[y][x]) | 0;
  return h;
}

let escena = null; // la del nivel en curso

function prepararEscena(L, id) {
  const mapa = huella(L);
  if (escena?.nivel !== L) {
    const { atlas } = LAMINAS[id];
    const reparto = repartir(L, id);
    const fases = Array.from({ length: FASES }, (_, f) => pintarSuelo(L, id, imagen(atlas), f, reparto));
    escena = { nivel: L, mapa: null, fases };
  }
  if (escena.mapa !== mapa) { // nivel nuevo o muro roto
    escena.mapa = mapa;
    escena.muros = pintarMuros(L, imagen(LAMINAS[id].atlas), imagen(LAMINAS[id].luz));
  }
  return escena;
}

// Si una lámina no llega a cargar, el tablero se ve liso pero se puede jugar.
function escenaLisa(b, L, id) {
  const { suelo, muro } = BIOMAS[id];
  for (let y = 0; y < L.rows; y += 1) {
    for (let x = 0; x < L.cols; x += 1) {
      const hay = L.grid[y][x];
      b.fillStyle = hay ? muro[3] : suelo[1 + ((x + y) % 2)];
      b.fillRect(x * T, y * T, T, T);
      if (hay) { b.fillStyle = muro[4]; b.fillRect(x * T, y * T, T, 2); b.fillStyle = muro[1]; b.fillRect(x * T, y * T + 10, T, 6); }
    }
  }
}

/** Suelo, adornos, muros y luz. `calor` (0 a 1): cuánto ha avanzado el derrumbe. */
export function dibujarEscena(b, L, id, calor, tiempo) {
  if (!listo(id)) { escenaLisa(b, L, id); return; }
  const e = prepararEscena(L, id);
  b.drawImage(e.fases[Math.floor(tiempo / MS_ADORNO) % FASES], 0, 0);
  if (calor > 0) {
    b.globalAlpha = (Math.round(calor * 6) / 6) * 0.5;
    b.fillStyle = BIOMAS[id].calor;
    b.fillRect(0, 0, L.cols * T, L.rows * T);
    b.globalAlpha = 1;
  }
  b.drawImage(e.muros, 0, 0);
}

// ------------------------------------------------------------------ derrumbe
/** Lava o escombro del tamaño del tablero, una vez por bioma y fotograma. */
const manto = (id, f) => pieza(`manto:${id}:${f}`, 320, 320, (_, x) => {
  const img = imagen(LAMINAS[id].manto);
  for (let j = 0; j < 320; j += 64) for (let i = 0; i < 320; i += 64) x.drawImage(img, f * 64, 0, 64, 64, i, j, 64, 64);
});

/** Prepara el derrumbe en la cuenta atrás, no en mitad de la partida. */
export function calentarEscenario(id) {
  if (id === 'refugio' || !listo(id)) return;
  for (let f = 0; f < (BIOMAS[id].caido === 'lava' ? FASES : 1); f += 1) manto(id, f);
}

const GIRO = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 };

/** Terreno ya cubierto, con su frente irregular. */
export function dibujarCaido(b, L, id, tiempo) {
  const h = L.hazard;
  if (!h.covered) return;
  const w = L.cols * T;
  const al = L.rows * T;
  const g = h.covered * T;
  const franja = (r) => ({ up: [0, al - r, w, r], down: [0, 0, w, r], left: [w - r, 0, r, al], right: [0, 0, r, al] }[h.dir]);
  const [x, y, rw, rh] = franja(g);
  if (!listo(id)) { b.fillStyle = BIOMAS[id].caido === 'lava' ? '#a83a16' : BIOMAS[id].muro[1]; b.fillRect(x, y, rw, rh); return; }
  const paso = BIOMAS[id].caido === 'lava' ? Math.floor(tiempo / MS_LAVA) : 0;
  b.drawImage(manto(id, paso % FASES), x, y, rw, rh, x, y, rw, rh);
  // Lo más lejano se apaga por escalones: importa el frente.
  b.fillStyle = 'rgba(5, 6, 8, 0.24)';
  [1, 2, 4].forEach((k) => { if (g > k * T) b.fillRect(...franja(g - k * T)); });
  const atlas = imagen(LAMINAS[id].atlas);
  b.save();
  if (h.dir === 'up') b.translate(0, al - g);
  else if (h.dir === 'down') b.translate(w, g);
  else if (h.dir === 'left') b.translate(w - g, al);
  else b.translate(g, 0);
  b.rotate(GIRO[h.dir]);
  const n = h.dir === 'up' || h.dir === 'down' ? L.cols : L.rows;
  for (let i = 0; i < n; i += 1) b.drawImage(atlas, (12 + ((Math.floor(ruido(i, h.covered, 1) * 4) + paso) % 4)) * T, 0, T, 6, i * T, -4, T, 6);
  b.restore();
}

/** Grietas de aviso de una casilla. nivel: 0, 1 o 2. */
export function dibujarGrieta(b, id, nivel, v, x, y) {
  if (!listo(id)) return;
  b.drawImage(imagen(LAMINAS[id].atlas), (12 + (v % 4)) * T, (3 + nivel) * T, T, T, x, y, T, T);
}
