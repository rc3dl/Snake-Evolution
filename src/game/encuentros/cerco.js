// ============================================================================
// Guía del cerco: qué falta para encerrar a un bicho, y por dónde se escaparía.
// ----------------------------------------------------------------------------
// La regla (hondon.js y topillo.js) solo dice sí o no. Esto la hace visible
// mientras se intenta: devuelve los huecos exactos que quedan por tapar, contando
// como cerrado lo que ya cierran los muros, los bordes y el cuerpo.
//
// No decide nada: si se borra, el juego se comporta igual.
// ============================================================================
import { casillas, HONDON, zonaDesde } from './hondon';
import { TOPILLO } from './topillo';

const LADOS = [{ x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 }];
const clave = (x, y) => y * 100 + x;

/**
 * El menor grupo de casillas libres que separa `origen` de todo lo que esté a
 * `radio` o más; entre los iguales, el más pegado al bicho. Es un corte mínimo:
 * cada casilla deja pasar un solo camino, y se buscan caminos hasta que no caben más.
 */
function corte(m, centro, origen, radio, cuerpo) {
  const suyas = new Set(origen.map((c) => clave(c.x, c.y)));
  const lejos = (x, y) => Math.max(Math.abs(x - centro.x), Math.abs(y - centro.y)) >= radio;
  const libre = (x, y) => !m.muro(x, y) && !cuerpo.has(clave(x, y));
  const entra = new Map(); // casilla usada → la anterior, o null si viene del bicho

  for (;;) {
    // Cada casilla tiene dos puertas: 0, se acaba de llegar; 1, se puede seguir.
    const previo = new Map();
    const cola = [];
    const visitar = (x, y, puerta, de) => {
      const k = clave(x, y) * 2 + puerta;
      if (previo.has(k)) return;
      previo.set(k, de);
      cola.push({ x, y, puerta, k });
    };
    const pasarA = (n, x, y) => {
      if (suyas.has(clave(x, y)) || !libre(x, y)) return;
      visitar(x, y, 0, n);
    };
    origen.forEach((c) => LADOS.forEach((d) => pasarA(null, c.x + d.x, c.y + d.y)));
    let fin = null;
    for (let i = 0; i < cola.length && !fin; i += 1) {
      const n = cola[i];
      const k = clave(n.x, n.y);
      if (n.puerta === 0) {
        if (!entra.has(k)) {
          if (lejos(n.x, n.y)) fin = n;
          else visitar(n.x, n.y, 1, n);
        } else if (entra.get(k)) { // deshacer el camino que ya entraba aquí
          const a = entra.get(k);
          visitar(a.x, a.y, 1, n);
        }
      } else {
        if (entra.has(k)) visitar(n.x, n.y, 0, n);
        LADOS.forEach((d) => pasarA(n, n.x + d.x, n.y + d.y));
      }
    }
    if (!fin) {
      // Lo que se alcanza hasta la puerta de entrada, pero no más allá, es el corte.
      return cola.filter((n) => n.puerta === 0 && !previo.has(n.k + 1)).map(({ x, y }) => ({ x, y }));
    }
    // Aplica el camino hallado, del final al principio.
    const pasos = [];
    for (let n = fin; n; n = previo.get(n.k)) pasos.unshift(n);
    aplicar(pasos, entra);
  }
}

function aplicar(pasos, entra) {
  const quita = [];
  const pone = [];
  pasos.forEach((n, i) => {
    const a = pasos[i - 1];
    if (n.puerta === 0 && !a) pone.push([null, n]);
    else if (a && n.puerta === 0 && a.puerta === 1 && clave(a.x, a.y) !== clave(n.x, n.y)) pone.push([a, n]);
    else if (a && n.puerta === 1 && a.puerta === 0 && clave(a.x, a.y) !== clave(n.x, n.y)) quita.push(a);
  });
  quita.forEach((a) => entra.delete(clave(a.x, a.y)));
  pone.forEach(([de, a]) => entra.set(clave(a.x, a.y), de ? { x: de.x, y: de.y } : null));
}

/**
 * @param {object} m  { snake, muro(x, y) }
 * @param {{x, y}} centro  @param {Array<{x, y}>} origen  Casillas que ocupa el bicho.
 * @param {number} tope    Casillas que puede alcanzar, como mucho, estando rodeado.
 * @returns {{ huecos, esquinas, dentro, lados, corto }}
 *   huecos: casillas que faltan por tapar (vacío = rodeado).
 *   esquinas: casillas de paso entre dos huecos; no hace falta taparlas, pero el cuerpo pasa por ellas.
 *   dentro: su terreno si se taparan.
 *   lados: borde de ese terreno, { x, y, d, cerrado, piedra }.
 *   corto: el cuerpo no alcanza para dar la vuelta aquí.
 */
export function guiaCerco(m, centro, origen, tope) {
  const cuerpo = new Set(m.snake.map((s) => clave(s.x, s.y)));
  const medio = origen.length > 1 ? 1 : 0;
  const zona = zonaDesde(m, origen, tope);
  let huecos = [];
  let dentro = zona;
  if (zona.length > tope) {
    for (let radio = medio + 3; radio > medio + 1; radio -= 1) {
      huecos = corte(m, centro, origen, radio, cuerpo);
      dentro = zonaDesde({ ...m, snake: [...m.snake, ...huecos] }, origen, tope);
      if (dentro.length <= tope) break;
    }
    // Si uno solo da a un rincón pequeño, no hace falta taparlo.
    huecos.slice().forEach((h) => {
      const resto = huecos.filter((c) => c !== h);
      const sin = zonaDesde({ ...m, snake: [...m.snake, ...resto] }, origen, tope);
      if (sin.length <= tope) { huecos = resto; dentro = sin; }
    });
  }
  const falta = new Set(huecos.map((c) => clave(c.x, c.y)));
  const suyas = new Set(dentro.map((c) => clave(c.x, c.y)));
  const lados = [];
  dentro.forEach((c) => LADOS.forEach((d) => {
    const [x, y] = [c.x + d.x, c.y + d.y];
    if (!suyas.has(clave(x, y))) lados.push({ x: c.x, y: c.y, d, cerrado: !falta.has(clave(x, y)), piedra: m.muro(x, y) });
  }));
  const esquinas = new Map();
  huecos.forEach((c) => [-1, 1].forEach((dx) => [-1, 1].forEach((dy) => {
    if (!falta.has(clave(c.x + dx, c.y + dy))) return;
    [[c.x + dx, c.y], [c.x, c.y + dy]].forEach(([x, y]) => {
      const k = clave(x, y);
      if (!m.muro(x, y) && !cuerpo.has(k) && !falta.has(k) && !suyas.has(k)) esquinas.set(k, { x, y });
    });
  })));
  // La vuelta más corta: el anillo pegado al bicho, sin lo que ya cierra la piedra.
  const r = medio + 1;
  let vuelta = 0;
  for (let y = -r; y <= r; y += 1) {
    for (let x = -r; x <= r; x += 1) {
      if (Math.max(Math.abs(x), Math.abs(y)) === r && !m.muro(centro.x + x, centro.y + y)) vuelta += 1;
    }
  }
  const corto = huecos.length > 0 && m.snake.length < vuelta - 1; // una esquina puede faltar
  return { huecos, esquinas: [...esquinas.values()], dentro, lados, corto };
}

export const guiaHondon = (m, j) => guiaCerco(m, j, casillas(j.x, j.y), casillas(0, 0).length + HONDON.cerco);
export const guiaTopillo = (m, p) => guiaCerco(m, p, [{ x: p.x, y: p.y }], TOPILLO.cerco);
