// Dibujo pixel-art de la serpiente a lo largo de su camino.
//
// Idea: el cuerpo es una TIRA que se recorre por longitud de arco. Cada casilla
// del cuerpo muestra el trozo de tira que le toca según su distancia a la cabeza,
// también en las curvas. Así el patrón avanza con la serpiente, el cuerpo nunca
// sale de la cuadrícula y una criatura nueva es solo un archivo de datos.
//
// La luz se calcula al hornear cada pieza (siempre arriba a la izquierda), de
// modo que un mismo dibujo queda bien iluminado en las cuatro direcciones.
//
// Este archivo no usa el DOM salvo en `lienzoDe`: las pruebas y el generador de
// PNG lo ejecutan tal cual en Node.

export const T = 16; // px de arte por casilla
export const LADO_CABEZA = 32; // la cabeza puede asomar fuera de su casilla
const PUNTA = 6; // la punta pasa del centro de la última casilla
export const COLA = 32 + PUNTA; // px de la tira de cola: así el patrón enlaza con el del cuerpo
const LUZ = [-0.55, -0.83];
const DESTELLO = '#fff6da';

// Tintas comunes. Las letras a-d usan las rampas de cada criatura:
//   a = tono medio · A = un paso más claro · 1 = un paso más oscuro (rampa a)
//   b/B/2, c/C/3 y d/D/4 igual. E, F y G son colores planos que no reciben luz.
const FIJOS = { W: '#fff6da', N: '#10141c', M: '#5a1530', L: '#f27a9b' };
const RAMPAS = 'abcd';
const OSCUROS = '1234';

const rgbDe = new Map();
function rgb(hex) {
  let v = rgbDe.get(hex);
  if (!v) {
    v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    rgbDe.set(hex, v);
  }
  return v;
}

/** Completa un dibujo simétrico del que solo se escribe la mitad de arriba. */
export function completar(filas, alto) {
  const f = filas.length === alto / 2 ? [...filas, ...[...filas].reverse()] : filas;
  if (f.length !== alto) throw new Error(`Se esperaban ${alto} o ${alto / 2} filas y hay ${filas.length}`);
  if (f.some((r) => r.length !== f[0].length)) throw new Error(`Filas de distinto ancho: ${f.map((r) => r.length)}`);
  return f;
}

/** Relieve suave a partir de la silueta: hacia dónde mira cada píxel. */
function relieve(filas, periodico) {
  const alto = filas.length;
  const ancho = filas[0].length;
  const lleno = (x, y) => {
    if (y < 0 || y >= alto) return 0;
    const xx = periodico ? (x + ancho * 4) % ancho : x;
    return xx >= 0 && xx < ancho && filas[y][xx] !== '.' ? 1 : 0;
  };
  const R = 4;
  const n = [];
  for (let y = 0; y < alto; y += 1) {
    for (let x = 0; x < ancho; x += 1) {
      let gx = 0;
      let gy = 0;
      for (let j = -R; j <= R; j += 1) {
        for (let i = -R; i <= R; i += 1) {
          if (lleno(x + i, y + j)) continue;
          const d2 = i * i + j * j;
          if (d2 > R * R + 2 || !d2) continue;
          const p = Math.exp(-d2 / 7) / Math.sqrt(d2);
          gx += i * p;
          gy += j * p;
        }
      }
      n.push(gx, gy);
    }
  }
  return n;
}

/** Pieza lista para muestrear: letras, relieve y contorno. */
export function pieza(filas, periodico) {
  const alto = filas.length;
  const ancho = filas[0].length;
  const letra = (x, y) => {
    if (y < 0 || y >= alto) return '.';
    const xx = periodico ? (x + ancho) % ancho : x;
    return xx < 0 || xx >= ancho ? '.' : filas[y][xx];
  };
  const conContorno = filas.map((fila, y) => [...fila].map((ch, x) => {
    if (ch !== '.') return ch;
    const toca = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !'.EFG'.includes(letra(x + i, y + j)));
    return toca ? 'K' : '.';
  }));
  return { ancho, alto, letras: conContorno, relieve: relieve(filas, periodico) };
}

/** Color final de una letra con la normal ya girada a la pantalla. */
function tinta(criatura, ch, nx, ny, modo) {
  if (ch === 'K') return criatura.contorno;
  if (modo === 'encendido' && 'EFG'.includes(ch)) return FIJOS.W;
  if (criatura.planos && criatura.planos[ch]) return criatura.planos[ch];
  if (FIJOS[ch]) return FIJOS[ch];
  let i = RAMPAS.indexOf(ch.toLowerCase());
  let nivel = ch >= 'A' && ch <= 'D' ? 3 : 2;
  if (i < 0) { i = OSCUROS.indexOf(ch); nivel = 1; }
  const rampa = criatura.rampas[RAMPAS[i]];
  if (!rampa) throw new Error(`La criatura ${criatura.id} no tiene tinta para "${ch}"`);
  const luz = nx * LUZ[0] + ny * LUZ[1];
  if (modo === 'encendido' && (i === 1 || !criatura.rampas.b)) nivel += 1;
  if (luz > 0.55) nivel += 1;
  else if (luz < -0.55) nivel -= 1;
  return rampa[Math.max(0, Math.min(rampa.length - 1, nivel))];
}

/**
 * Modos: 'normal', 'destello' (golpe absorbido, silueta clara), 'encendido'
 * (combo: las marcas del lomo se avivan) y 'apagado' (muerte: ceniza fría).
 */
function colorDe(criatura, ch, nx, ny, modo) {
  if (modo === 'destello') return DESTELLO;
  const color = tinta(criatura, ch, nx, ny, modo);
  if (modo !== 'apagado') return color;
  const c = rgb(color);
  const gris = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  return `#${[0.42, 0.46, 0.52].map((k) => Math.round(gris * k + 14).toString(16).padStart(2, '0')).join('')}`;
}

// ------------------------------------------------------------ preparación
const preparadas = new Map();

function preparar(criatura) {
  let p = preparadas.get(criatura.id);
  if (p && p.criatura === criatura) return p;
  const tiras = criatura.cuerpo.map((f) => pieza(completar(f, T), true));
  const colas = criatura.cola.map((f) => pieza(completar(f, T), false));
  p = { criatura, tiras, colas, cabezas: new Map() };
  preparadas.set(criatura.id, p);
  return p;
}

export const GESTOS = ['normal', 'parpadeo', 'boca', 'gesto', 'ko', 'mira-izq', 'mira-der'];

function filasCabeza(criatura, gesto) {
  const mitad = LADO_CABEZA / 2;
  const margen = (LADO_CABEZA - 24) / 2;
  const base = criatura.cabeza;
  const filas = [];
  for (let y = 0; y < mitad; y += 1) {
    const f = base[y - margen] || '';
    filas.push([...`${'.'.repeat(margen)}${f}`.padEnd(LADO_CABEZA, '.')]);
  }
  const parche = (lista) => lista.forEach(([fila, col, texto]) => {
    [...texto].forEach((ch, i) => { if (ch !== ' ') filas[fila + margen][col + margen + i] = ch; });
  });
  if (gesto === 'boca' || gesto === 'gesto') parche(criatura.gestos[gesto] || []);
  if (gesto === 'parpadeo' || gesto === 'ko') {
    if (criatura.gestos[gesto]) parche(criatura.gestos[gesto]);
    else {
      const ojo = [];
      filas.forEach((f, y) => f.forEach((ch, x) => { if (ch === 'W' || ch === 'N') ojo.push([x, y]); }));
      const y0 = Math.min(...ojo.map((o) => o[1]));
      const y1 = Math.max(...ojo.map((o) => o[1]));
      const x0 = Math.min(...ojo.map((o) => o[0]));
      ojo.forEach(([x, y]) => {
        if (gesto === 'parpadeo') filas[y][x] = y === Math.round((y0 + y1) / 2) ? 'N' : criatura.parpado || 'a';
        else filas[y][x] = (x - x0) === (y - y0) || (x - x0) === (y1 - y) ? 'N' : 'W';
      });
    }
  }
  return filas.map((f) => f.join(''));
}

/** Los ojos miran a un lado: las pupilas se corren un píxel dentro del ojo. */
function mirar(filas, dy) {
  const g = filas.map((f) => [...f]);
  const ys = [...g.keys()];
  if (dy > 0) ys.reverse();
  ys.forEach((y) => g[y].forEach((ch, x) => {
    if (ch !== 'N' || !g[y + dy] || !'W'.includes(g[y + dy][x])) return;
    g[y + dy][x] = 'N';
    g[y][x] = 'W';
  }));
  return g.map((f) => f.join(''));
}

// ------------------------------------------------------------ horneado (RGBA)
function poner(datos, i, hex) {
  const c = rgb(hex);
  datos[i] = c[0];
  datos[i + 1] = c[1];
  datos[i + 2] = c[2];
  datos[i + 3] = 255;
}

/** Un dibujo cuadrado que mira a la derecha, girado a `dir` y con la luz en su sitio. */
export function hornearFigura(criatura, z, dir, modo = 'normal') {
  const L = z.ancho;
  const datos = new Uint8ClampedArray(L * L * 4);
  for (let y = 0; y < L; y += 1) {
    for (let x = 0; x < L; x += 1) {
      // Coordenadas del dibujo (mirando a la derecha) de este píxel de pantalla.
      let ax = x;
      let ay = y;
      if (dir.x === -1) { ax = L - 1 - x; } else if (dir.y === 1) { ax = y; ay = x; } else if (dir.y === -1) { ax = L - 1 - y; ay = x; }
      const ch = z.letras[ay][ax];
      if (ch === '.') continue;
      const gx = z.relieve[(ay * L + ax) * 2];
      const gy = z.relieve[(ay * L + ax) * 2 + 1];
      let nx = gx;
      let ny = gy;
      if (dir.x === -1) nx = -gx;
      else if (dir.y === 1) { nx = gy; ny = gx; } else if (dir.y === -1) { nx = gy; ny = -gx; }
      poner(datos, (y * L + x) * 4, colorDe(criatura, ch, nx, ny, modo));
    }
  }
  return datos;
}

/** Cabeza en una dirección. dir = {x, y}. */
export function pixelesCabeza(criatura, dir, gesto = 'normal', modo = 'normal') {
  const p = preparar(criatura);
  let z = p.cabezas.get(gesto);
  if (!z) {
    const mira = gesto.startsWith('mira-') ? (gesto === 'mira-izq' ? -1 : 1) : 0;
    let filas = completar(filasCabeza(criatura, gesto), LADO_CABEZA);
    if (mira) filas = mirar(filas, mira);
    z = pieza(filas, false);
    p.cabezas.set(gesto, z);
  }
  return hornearFigura(criatura, z, dir, modo);
}

/**
 * Una casilla del cuerpo.
 *   hacia / desde: vector hacia la casilla de delante y hacia la de detrás.
 *   s0: distancia (px) de la cabeza al centro de esta casilla.
 *   largo: distancia de la cabeza a la punta lógica de la cola.
 *   bulto: px desde el centro de esta casilla hasta un bocado que baja, o null.
 */
export function pixelesCuerpo(criatura, hacia, desde, s0, largo, cuadro = 0, modo = 'normal', bulto = null) {
  const p = preparar(criatura);
  const tira = p.tiras[cuadro % p.tiras.length];
  const cola = p.colas[cuadro % p.colas.length];
  const fin = largo + PUNTA;
  const iniCola = fin - COLA;
  const datos = new Uint8ClampedArray(T * T * 4);
  const recto = hacia.x === -desde.x && hacia.y === -desde.y;
  // En una curva, el centro del giro es la esquina entre las dos salidas.
  const cx = (hacia.x + desde.x) * 8;
  const cy = (hacia.y + desde.y) * 8;
  const giro = Math.sign(desde.x * hacia.y - desde.y * hacia.x);
  for (let y = 0; y < T; y += 1) {
    for (let x = 0; x < T; x += 1) {
      const px = x + 0.5 - 8;
      const py = y + 0.5 - 8;
      let tx; let ty; let atras; let lado; // tangente hacia delante, avance hacia atrás, lado
      if (recto) {
        tx = hacia.x;
        ty = hacia.y;
        atras = -(px * tx + py * ty);
        lado = px * -ty + py * tx;
      } else {
        const rx = px - cx;
        const ry = py - cy;
        const r = Math.hypot(rx, ry);
        if (r > 16) continue;
        // Ángulo 0 en la salida delantera, 90° en la trasera.
        const f = Math.atan2(Math.abs(rx * hacia.x + ry * hacia.y), Math.abs(rx * desde.x + ry * desde.y));
        atras = (f / (Math.PI / 2)) * 16 - 8;
        lado = (r - 8) * giro;
        // Tangente perpendicular al radio, orientada hacia delante.
        tx = -ry / r;
        ty = rx / r;
        if (tx * (hacia.x - desde.x) + ty * (hacia.y - desde.y) < 0) { tx = -tx; ty = -ty; }
      }
      const s = Math.floor(s0 + atras);
      if (s < 0 || s >= fin) continue;
      const hincha = bulto === null ? 1 : 1 + 0.4 * Math.exp(-(((atras - bulto) / 6) ** 2));
      const v = Math.floor(lado / hincha + 8);
      if (v < 0 || v >= T) continue;
      const enCola = s >= iniCola;
      const z = enCola ? cola : tira;
      const u = enCola ? COLA - 1 - (s - iniCola) : z.ancho - 1 - (s % z.ancho);
      const ch = z.letras[v][u];
      if (ch === '.') continue;
      const i = (v * z.ancho + u) * 2;
      const na = z.relieve[i]; // a lo largo (hacia delante)
      const nl = z.relieve[i + 1]; // hacia el lado
      poner(datos, (y * T + x) * 4, colorDe(criatura, ch, na * tx - nl * ty, na * ty + nl * tx, modo));
    }
  }
  return datos;
}

// ------------------------------------------------------------ recorrido
const vecinas = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const resta = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });

/**
 * Qué casillas hay que pintar en este instante. Función pura.
 * `t` (0 a 1) es el avance dentro del tick, igual que `slideProgress`.
 */
export function plan({ celdas, previas, t, dir }) {
  const sinRepetir = (l) => l.filter((c, i) => !i || c.x !== l[i - 1].x || c.y !== l[i - 1].y);
  const cam = sinRepetir(celdas);
  const ant = previas && previas.length ? sinRepetir(previas) : cam;
  const cabezaPrevia = ant[0];
  const seMovio = cabezaPrevia.x !== cam[0].x || cabezaPrevia.y !== cam[0].y;
  const k = seMovio ? Math.round(Math.max(0, Math.min(1, t)) * T) : T;
  // Túnel: sale por un borde y entra por el opuesto. La cabeza no cruza el tablero:
  // se ve salir por un lado mientras asoma por el otro.
  const cruza = (cam[0].x - cabezaPrevia.x) * dir.x + (cam[0].y - cabezaPrevia.y) * dir.y < 0;
  const origen = cruza ? resta(cam[0], dir) : cabezaPrevia;
  const cabeza = {
    x: Math.round(origen.x * T + (cam[0].x - origen.x) * k),
    y: Math.round(origen.y * T + (cam[0].y - origen.y) * k),
  };
  const sale = cruza && k < T ? { x: cabezaPrevia.x * T + dir.x * k, y: cabezaPrevia.y * T + dir.y * k } : null;
  // La casilla que la cola está dejando libre. Si creció, la cola no se mueve.
  const ultima = cam[cam.length - 1];
  const colaPrevia = ant[ant.length - 1];
  const camino = cam.slice();
  const seRetira = seMovio && k < T && vecinas(colaPrevia, ultima) && !cam.some((c) => c.x === colaPrevia.x && c.y === colaPrevia.y);
  if (seRetira) camino.push(colaPrevia);
  const largo = (cam.length - 1) * T - (seRetira ? 0 : T - k);
  const piezas = [];
  for (let i = camino.length - 1; i >= 0; i -= 1) {
    const c = camino[i];
    const delante = i ? camino[i - 1] : null;
    const detras = camino[i + 1] || null;
    let hacia = delante && vecinas(delante, c) ? resta(delante, c) : null;
    let desde = detras && vecinas(detras, c) ? resta(detras, c) : null;
    if (!hacia && !desde) { hacia = { ...dir }; desde = { x: -dir.x, y: -dir.y }; }
    // `|| 0` evita el -0, que rompería las claves de la caché.
    if (!hacia) hacia = { x: -desde.x || 0, y: -desde.y || 0 };
    if (!desde) desde = { x: -hacia.x || 0, y: -hacia.y || 0 };
    piezas.push({ x: c.x * T, y: c.y * T, hacia, desde, s0: (i - 1) * T + k });
  }
  return { piezas, cabeza, sale, largo };
}

// ------------------------------------------------------------ lienzos y caché
const cache = new Map();
const MAX_CACHE = 3000; // piezas de 16×16: 1 KB cada una y otro su sombra

function nuevoLienzo(ancho, alto, datos) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  c.getContext('2d').putImageData(new ImageData(datos, ancho, alto), 0, 0);
  return c;
}

/** Lienzo guardado con su sombra. Al llenarse, sale el que lleva más tiempo sin usarse. */
export function lienzoDe(clave, ancho, alto, hacer) {
  let c = cache.get(clave);
  if (c) {
    // Al final de la lista: así nunca se tira lo que se está usando.
    cache.delete(clave);
    cache.set(clave, c);
    return c;
  }
  const datos = hacer();
  const negro = new Uint8ClampedArray(datos.length);
  for (let i = 3; i < datos.length; i += 4) negro[i] = datos[i];
  c = { dibujo: nuevoLienzo(ancho, alto, datos), sombra: nuevoLienzo(ancho, alto, negro) };
  if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
  cache.set(clave, c);
  return c;
}

export const cod = (v) => (v.x + 1) * 3 + v.y + 1;

/**
 * Dibuja la serpiente en el búfer de 16 px por casilla y devuelve dónde quedó
 * la esquina de la casilla de la cabeza, en px del búfer.
 *   criatura   datos de la apariencia
 *   gesto      uno de GESTOS
 *   tiempo     ms del motor; 0 con movimiento reducido
 *   modo       'normal' | 'destello' | 'encendido' | 'apagado', o una función
 *              (distancia a la cabeza en px) => modo, para apagarla por tramos
 *   dentro     px de cuerpo que ya han entrado por la trampilla (sin cabeza)
 *   bultos     distancias a la cabeza (px) de los bocados que bajan por el cuerpo
 */
export function dibujarSerpiente(b, { criatura, celdas, previas, t, dir, tiempo = 0, gesto = 'normal', modo = 'normal', bultos = [], dentro = 0 }) {
  const recorrido = plan({ celdas, previas, t: dentro ? 1 : t, dir });
  const { cabeza, sale, largo } = recorrido;
  // Lo que ya entró no se pinta; el resto avanza por el mismo camino.
  const piezas = dentro ? recorrido.piezas.map((p) => ({ ...p, s0: p.s0 + dentro })).filter((p) => p.s0 - 8 < largo + PUNTA) : recorrido.piezas;
  nuevas = 0;
  const modoEn = typeof modo === 'function' ? modo : () => modo;
  const cuadro = Math.floor(tiempo / (criatura.msCuadro || 140)) % cuadrosDe(criatura);
  const dibujos = piezas.map((p) => {
    const cerca = bultos.find((q) => Math.abs(q - p.s0) < 20);
    const bulto = cerca === undefined ? null : Math.round((cerca - p.s0) / 4) * 4;
    return trozo(criatura, p, largo, cuadro, modoEn(Math.max(0, p.s0)), bulto);
  });
  const mc = modoEn(0);
  const L = LADO_CABEZA;
  const lc = lienzoDe(`${criatura.id}|c|${cod(dir)}|${gesto}|${mc}`, L, L, () => pixelesCabeza(criatura, dir, gesto, mc));
  const hx = cabeza.x + 8 - L / 2;
  const hy = cabeza.y + 8 - L / 2;

  // Sombra: la misma silueta, 3 px más abajo.
  const opacidad = b.globalAlpha;
  b.globalAlpha = 0.35 * opacidad;
  piezas.forEach((p, i) => { const d = dibujos[i]; b.drawImage(d.c.sombra, d.x, d.y, T, T, p.x, p.y + 3, T, T); });
  if (!dentro) b.drawImage(lc.sombra, hx, hy + 3);
  if (sale && !dentro) b.drawImage(lc.sombra, sale.x + 8 - L / 2, sale.y + 11 - L / 2);
  b.globalAlpha = opacidad;
  piezas.forEach((p, i) => { const d = dibujos[i]; b.drawImage(d.c.dibujo, d.x, d.y, T, T, p.x, p.y, T, T); });
  if (!dentro) b.drawImage(lc.dibujo, hx, hy);
  if (sale && !dentro) b.drawImage(lc.dibujo, sale.x + 8 - L / 2, sale.y + 8 - L / 2);
  return cabeza;
}

const cuadrosDe = (criatura) => Math.max(criatura.cuerpo.length, criatura.cola.length);
const LEJOS = 1e6;

let nuevas = 0; // piezas dibujadas en este fotograma
const NUEVAS_POR_FOTOGRAMA = 2;

/** Tramo recto del cuerpo, un periodo más una casilla: se recorta según la fase. */
function tramoRecto(criatura, hacia, cuadro, modo) {
  const periodo = criatura.cuerpo[0][0].length;
  const n = periodo / T + 1;
  const acostado = hacia.x !== 0;
  const ancho = acostado ? n * T : T;
  const alto = acostado ? T : n * T;
  return lienzoDe(`${criatura.id}|r|${cod(hacia)}|${cuadro}|${modo}`, ancho, alto, () => {
    const datos = new Uint8ClampedArray(ancho * alto * 4);
    const desde = { x: -hacia.x || 0, y: -hacia.y || 0 };
    for (let i = 0; i < n; i += 1) {
      const px = pixelesCuerpo(criatura, hacia, desde, 8 + i * T, LEJOS, cuadro, modo);
      const lugar = hacia.x + hacia.y > 0 ? n - 1 - i : i;
      for (let y = 0; y < T; y += 1) {
        const x0 = acostado ? lugar * T : 0;
        const y0 = acostado ? y : lugar * T + y;
        datos.set(px.subarray(y * T * 4, (y + 1) * T * 4), (y0 * ancho + x0) * 4);
      }
    }
    return datos;
  });
}

/** Lienzo y recorte que corresponden a una casilla del cuerpo. */
function trozo(criatura, p, largo, cuadro, modo, bulto) {
  const periodo = criatura.cuerpo[0][0].length;
  // La caché solo distingue lo que se ve: la fase del patrón, el corte de la cabeza
  // y, si toca la cola, lo que falta hasta la punta. Si la clave llevara el largo de
  // la serpiente, cada manzana obligaría a dibujar casi todo de nuevo.
  const falta = largo + PUNTA - COLA - p.s0; // px hasta donde empieza la tira de cola
  const cuello = p.s0 < 8;
  const conCola = falta < 8;
  const soloCola = falta <= -8;
  const medio = !cuello && !conCola;
  const fase = (p.s0 - 8 + periodo * 2) % periodo;
  if (medio && bulto === null && p.hacia.x === -p.desde.x && p.hacia.y === -p.desde.y) {
    const c = tramoRecto(criatura, p.hacia, cuadro, modo);
    const corrido = p.hacia.x + p.hacia.y > 0 ? periodo - fase : fase;
    return { c, x: p.hacia.x ? corrido : 0, y: p.hacia.x ? 0 : corrido };
  }
  const corte = cuello ? `c${p.s0}` : soloCola ? 'x' : fase;
  const claveDe = (m, q) => `${criatura.id}|${cod(p.hacia)}${cod(p.desde)}|${corte}|${conCola ? falta : 'm'}|${cuadro}|${m}|${q}`;
  const clave = claveDe(modo, bulto);
  if (!cache.has(clave)) {
    // Dibujar muchas piezas nuevas en un fotograma da un tirón. Pasado el tope, este
    // tramo sale un instante sin bulto o sin encender, si eso ya está dibujado.
    if (nuevas >= NUEVAS_POR_FOTOGRAMA && modo !== 'destello') {
      const simple = [claveDe(modo, null), claveDe('normal', null)].find((k) => cache.has(k));
      if (simple) return { c: lienzoDe(simple), x: 0, y: 0 };
    }
    nuevas += 1;
  }
  const c = lienzoDe(clave, T, T, () => pixelesCuerpo(criatura, p.hacia, p.desde, medio ? 8 + fase : p.s0, conCola ? largo : LEJOS, cuadro, modo, bulto));
  return { c, x: 0, y: 0 };
}

// ------------------------------------------------------------ precalentado
const DIRS = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];

// Lo normal primero; después, el cuerpo encendido, que se ve en cada combo. Sus curvas
// no: con criaturas de varios cuadros no cabrían en la caché, y se dibujan al vuelo.
function* pendientes(criatura) {
  for (const modo of ['normal', 'encendido']) yield* pendientesDe(criatura, modo);
}

function* pendientesDe(criatura, modo) {
  const periodo = criatura.cuerpo[0][0].length;
  for (const dir of DIRS) for (const g of GESTOS) yield () => lienzoDe(`${criatura.id}|c|${cod(dir)}|${g}|${modo}`, LADO_CABEZA, LADO_CABEZA, () => pixelesCabeza(criatura, dir, g, modo));
  for (let q = 0; q < cuadrosDe(criatura); q += 1) {
    for (const hacia of DIRS) {
      yield () => tramoRecto(criatura, hacia, q, modo);
      for (const desde of DIRS) {
        if (modo !== 'normal' || desde.x * hacia.x + desde.y * hacia.y) continue;
        for (let f = 0; f < periodo; f += 1) yield () => trozo(criatura, { hacia, desde, s0: 8 + f }, LEJOS, q, modo, null);
      }
      // La cola en recto; en curva aparece de tres en tres y no se nota.
      const recta = { x: -hacia.x || 0, y: -hacia.y || 0 };
      for (let r = -16; r < COLA + 2; r += 1) yield () => trozo(criatura, { hacia, desde: recta, s0: 320 - r }, 320, q, modo, null);
      // El cuello, que cambia en cada píxel que avanza.
      for (let s0 = -8; s0 < 8; s0 += 1) yield () => trozo(criatura, { hacia, desde: recta, s0 }, LEJOS, q, modo, null);
    }
  }
}

let precalentado = null;
/**
 * Hornea por adelantado lo que se verá al jugar. Llamar una vez por fotograma en
 * la cuenta atrás o en el campamento; devuelve true cuando ya no queda nada.
 */
export function precalentar(criatura, msMax = 3) {
  if (!precalentado || precalentado.id !== criatura.id) precalentado = { id: criatura.id, cola: pendientes(criatura) };
  const fin = performance.now() + msMax;
  while (performance.now() < fin) {
    const sig = precalentado.cola.next();
    if (sig.done) return true;
    nuevas = 0; // aquí no hay fotograma que proteger: se dibuja de verdad
    sig.value();
  }
  return false;
}

/** Tamaño de la caché, para pruebas de rendimiento. */
export const piezasEnCache = () => cache.size;
