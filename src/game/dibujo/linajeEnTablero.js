// Despertar de un linaje: su color recorre el cuerpo de la cabeza a la cola y su
// emblema sube sobre ella. En la plenitud pasa una segunda onda. El momento y los
// colores están en efectos.js; aquí solo se dibuja.

import { COLOR_LINAJE } from './efectos';

const T = 16;
const TINTA = '#0c1113';
const ONDA_MS = 600; // de la cabeza a la cola, mida lo que mida
const EMBLEMA = { desde: 60, tam: 32, sube: 10 };

function rombo(b, x, y, r, color) {
  b.fillStyle = color;
  for (let i = -r; i <= r; i += 1) {
    const w = r - Math.abs(i);
    b.fillRect(x - w, y + i, w * 2 + 1, 1);
  }
}

/** `t`: avance del paso. `icono(nombre)`: dibujo de un icono de la interfaz. */
export function dibujarLinaje(b, engine, t, icono) {
  const fx = engine.visuales;
  const L = engine.levelState;
  const l = fx.linaje;
  if (!l || !COLOR_LINAJE[l.id] || fx.reloj < l.desde) return;
  const ms = fx.reloj - l.desde;
  const color = COLOR_LINAJE[l.id];
  const lugar = (i) => {
    const a = L.prevSnake?.[i] || L.snake[i];
    const c = L.snake[i];
    const lejos = Math.abs(a.x - c.x) + Math.abs(a.y - c.y) > 1; // túnel o salto
    const u = lejos ? 1 : t;
    return { x: Math.round((a.x + (c.x - a.x) * u) * T) + 8, y: Math.round((a.y + (c.y - a.y) * u) * T) + 8 };
  };

  if (!fx.reducido) {
    const n = L.snake.length;
    for (let onda = 0; onda < l.rango; onda += 1) {
      const frente = ((ms - onda * 300) / ONDA_MS) * (n + 4);
      // Lo que ya recorrió queda encendido hasta el final; después se apaga igual, desde la cabeza.
      const apagado = Math.max(0, ((ms - l.dura + 200) / 200) * n);
      for (let i = Math.max(1, Math.ceil(apagado)); i <= Math.min(n - 1, frente); i += 1) {
        const { x, y } = lugar(i);
        const r = [7, 6, 5][Math.floor(frente - i)] || 4;
        rombo(b, x, y, r + 1, TINTA);
        rombo(b, x, y, r, color);
        if (r > 5) rombo(b, x, y, r - 5, '#ffffff');
      }
    }
  }

  // El emblema parpadea al irse y nunca se sale del tablero ni tapa la cabeza.
  const queda = l.dura - ms;
  if (ms < EMBLEMA.desde || (!fx.reducido && queda < 160 && Math.floor(queda / 40) % 2)) return;
  const { x, y } = lugar(0);
  const alto = fx.reducido ? EMBLEMA.sube : Math.round(EMBLEMA.sube * Math.min(1, (ms - EMBLEMA.desde) / 240));
  const arriba = y - 16 - EMBLEMA.sube - EMBLEMA.tam >= 0;
  const ey = arriba ? y - 14 - alto - EMBLEMA.tam : y + 14 + alto;
  const ex = Math.min(L.cols * T - EMBLEMA.tam, Math.max(0, x - EMBLEMA.tam / 2));
  b.drawImage(icono(`linaje-${l.id}`), ex, ey, EMBLEMA.tam, EMBLEMA.tam);
}
