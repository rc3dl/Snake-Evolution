// Lo que se ve en el combate contra Hondón. Se suma a `Efectos` (efectos.js) con
// los avisos `jefe-*`, y solo lee el estado del encuentro.
//
// Orden de importancia, de más a menos: carril de la embestida, trampilla abierta,
// serpiente, Hondón, adornos. Por eso la tierra va debajo de todos, nada tapa el
// carril mientras avisa, y el rojo y el violeta no se usan para adornar.

import FICHA from '@/assets/sprites/efectos-hondon.json';
import HOJA_URL from '@/assets/sprites/efectos-hondon.png';
import { cargarHoja, sumarEventos } from './efectos';
import { lugarDeHondon } from './hondon';
import { avanceDelPaso } from './paso';

const T = 16;
const TIERRA = ['#cfa873', '#a87b4f', '#543524'];
const PIEDRA = ['#d2dad0', '#a9b8b1', '#5b6b6c'];
const MARFIL = ['#ffffff', '#fbf3da', '#e6d8b0'];
const TRAMPILLA = ['#f6ecff', '#d9c2ff', '#b48cff'];
const PELIGRO = '#e4513a';
const CONTACTO = 60; // ms que tarda en verse tocar el muro tras decidirlo el motor (ver lugarDeHondon)
const CAE_LOSA = 0.7; // parte de `apretado` en la que salta la losa (ver `pose`)

const rumbo = (d) => Math.atan2(d.y, d.x);
const estado = new WeakMap(); // Efectos -> lo que este módulo recuerda

const memoria = (fx) => {
  if (!estado.has(fx)) estado.set(fx, { lado: 1, polvo: 0, latido: 0 });
  return estado.get(fx);
};

/** Goteo continuo. Lo llama Efectos una vez por fotograma. */
export function ambienteHondon(fx, engine, ms) {
  const L = engine.levelState;
  const j = L?.jefe;
  if (!j) return;
  const m = memoria(fx);
  if (fx.reducido && j.estado === 'libre') {
    m.latido += ms;
    if (m.latido > 0) { // marco fijo en la salida, sin latir
      m.latido = -1000;
      fx.marcar(L.exit.x, L.exit.y, TRAMPILLA[2], 1100);
    }
  }
  if (fx.reducido || !['playing', 'choosing'].includes(engine.state)) return;
  const { x, y } = lugarDeHondon(L, avanceDelPaso(engine));

  m.polvo += ms;
  if (j.estado === 'embestir' && m.polvo > 55) {
    m.polvo = 0;
    const de = rumbo(j.mira);
    const [lx, ly] = [-j.mira.y, j.mira.x];
    m.lado = -m.lado; // una garra y la otra
    const lado = m.lado * 16;
    fx.animar('hondon-surco', x - j.mira.x * 20 + lx * lado, y - j.mira.y * 20 + ly * lado, { capa: 'debajo' });
    fx.soltar(2, x - j.mira.x * 22 + lx * lado, y - j.mira.y * 22 + ly * lado, { colores: TIERRA, hacia: de + Math.PI, abre: 1.1, vel: 95, vida: 260, tam: 3 });
  }
  if (j.estado === 'asomar' && m.polvo > 90) {
    m.polvo = 0;
    // Piedrecillas que saltan donde va a salir.
    fx.soltar(1, x + (fx.azar() - 0.5) * 44, y + (fx.azar() - 0.5) * 44, { colores: TIERRA, hacia: -Math.PI / 2, abre: 0.8, vel: 46, vida: 260, cae: 190 });
  }
  if (j.estado === 'libre') {
    m.latido += ms;
    // La salida llama cada 1,2 s hasta que entras.
    if (m.latido > 1200) {
      m.latido = 0;
      fx.animar('anillo-trampilla', L.exit.x * T + 8, L.exit.y * T + 8, { capa: 'debajo' });
    }
  }
}

/**
 * Cuánto falta para la embestida, sin leer ni contar: dos trazos crecen por los
 * bordes del carril y llegan al final justo cuando arranca. Se guía por los pasos del
 * motor, así que con Freno táctico también dice la verdad. Va sobre las marcas del
 * suelo y debajo de la serpiente.
 */
export function dibujarCuentaCarril(b, j, t) {
  if (j.estado !== 'aviso' || !j.carril.length) return;
  const { x: dx, y: dy } = j.mira;
  const largo = (c) => (c.x - j.x) * dx + (c.y - j.y) * dy;
  // El carril no siempre es un rectángulo completo: cada borde sigue a sus casillas.
  const parte = Math.min(1, (j.t + t) / j.dura);
  b.fillStyle = PELIGRO;
  [-1, 1].forEach((lado) => {
    const fila = j.carril.filter((c) => (c.x - j.x) * -dy + (c.y - j.y) * dx === lado);
    if (!fila.length) return;
    const desde = Math.min(...fila.map(largo));
    const pasos = Math.max(...fila.map(largo)) + 1 - desde;
    const px = Math.round(pasos * T * parte);
    const a = desde * T - 8; // borde de la casilla más cercana, desde el centro de Hondón
    const [ox, oy] = [j.x * T + 8, j.y * T + 8];
    const l = lado * 24 - (lado > 0 ? 3 : 0);
    if (dx) b.fillRect(dx > 0 ? ox + a : ox - a - px, oy + l * dx - (dx < 0 ? 3 : 0), px, 3);
    else b.fillRect(ox - l * dy - (dy > 0 ? 3 : 0), dy > 0 ? oy + a : oy - a - px, 3, px);
  });
}

// ---------------------------------------------------------------- avisos
const AVISOS = {
  'jefe-suelo'(fx, d) { fx.marcar(d.x - 1, d.y - 1, TIERRA[0], Math.min(d.ms || 600, 900), 3); },
  'jefe-entra'(fx, d, x, y) {
    fx.temblar(2, 260, 'y');
    fx.soltar(18, x, y, { colores: TIERRA, vel: 110, vida: 520, tam: 3, cae: 130, radio: 20 });
  },
  'jefe-escucha'(fx, d, x, y) {
    fx.animar('hondon-tierra', x, y, { capa: 'debajo' });
    // De dónde le llega el ruido: de tu cabeza hacia él.
    const c = fx.nivel?.snake[0];
    if (!c) return;
    const a = Math.atan2(d.y - c.y, d.x - c.x);
    const giro = Math.round(a / (Math.PI / 2)) * (Math.PI / 2);
    fx.tras(180, () => fx.animar('hondon-oido', c.x * T + 8 + Math.cos(giro) * 14, c.y * T + 8 + Math.sin(giro) * 14, { giro }));
  },
  // El aviso lo dan el carril y `dibujarCuentaCarril`: aquí no se añade nada encima.
  'jefe-ataque'(fx, d, x, y) {
    fx.temblar(1, 140);
    fx.animar('hondon-tierra', x, y, { capa: 'debajo' });
  },
  'jefe-choca'(fx, d, x, y) {
    const j = fx.nivel?.jefe;
    const mira = j?.mira || { x: 1, y: 0 };
    // Al rebotar ya mira al otro lado: el golpe fue a su espalda.
    const s = j?.rebotado && j.estado === 'aviso' ? -1 : 1;
    const dir = { x: mira.x * s, y: mira.y * s };
    fx.tras(CONTACTO, () => {
      fx.animar('hondon-impacto', x + dir.x * 8, y + dir.y * 8, { giro: rumbo(dir) });
      fx.soltar(14, x + dir.x * 24, y + dir.y * 24, { colores: d.contra === 'cuerpo' ? TIERRA : PIEDRA, hacia: rumbo(dir) + Math.PI, abre: 2.4, vel: 130, vida: 460, tam: 3, cae: 120 });
      fx.temblar(3, 220, dir.x ? 'x' : 'y');
      fx.marcar(d.x - 1, d.y - 1, MARFIL[2], 320, 3);
    });
  },
  'jefe-expuesto'(fx, d, x, y) { fx.animar('anillo-marfil', x, y, { capa: 'debajo' }); },
  'jefe-cerco'(fx, d, x, y) {
    memoria(fx).apretado = d.ms || 2300;
    fx.animar('hondon-cerco', x, y);
    fx.destello = { color: MARFIL[1], desde: fx.reloj, dura: 420 }; // más de 100 ms: cuerpo encendido
    fx.temblar(1, 200);
    fx.marcar(d.x - 2, d.y - 2, MARFIL[1], 400, 5);
  },
  // Llega junto a `jefe-cerco`, pero la losa salta cuando salta en el dibujo.
  'jefe-golpe'(fx, d, x, y) {
    const texto = { 2: '¡Una losa menos!', 1: '¡Queda una!', 0: '¡Libre!' }[d.restante];
    fx.tras((memoria(fx).apretado || 2300) * CAE_LOSA, () => {
      fx.animar('hondon-losa', x, y);
      fx.soltar(20, x, y, { colores: PIEDRA, vel: 150, vida: 620, tam: 3, cae: 170, radio: 8 });
      fx.temblar(3, 240);
      fx.marcar(d.x - 1, d.y - 1, PIEDRA[0], 400, 3);
      if (texto) fx.rotular(texto, x, y - 34, '#ffedb0', { dura: 1200, tam: 1.05, sube: 0.5 });
    });
  },
  'jefe-se-libra'(fx, d, x, y) {
    fx.soltar(12, x, y, { colores: TIERRA, vel: 90, vida: 340, radio: 18 });
    fx.rotular('Se escapa', x, y - 30, '#f1e4c3', { dura: 800, tam: 0.8 });
  },
  'jefe-se-hunde'(fx, d, x, y) { fx.animar('hondon-tierra', x, y, { capa: 'debajo' }); },
  // Lo que te cuesta lo cuenta 'cola-perdida' (o el escudo, o la armadura).
  'jefe-acierto'(fx, d, x, y) {
    const mira = fx.nivel?.jefe?.mira || { x: 1, y: 0 };
    fx.temblar(3, 240);
    fx.animar('hondon-resoplido', x + mira.x * 30, y + mira.y * 30, { giro: rumbo(mira) });
  },
  'cola-perdida'(fx, d, x, y) {
    fx.gracia = null;
    fx.destello = { desde: fx.reloj, dura: 90 };
    fx.animar('choque', x, y);
    fx.temblar(3, 220);
    fx.marcar(d.x, d.y, PELIGRO, 400);
    // La cola se deshace segmento a segmento: se ve cuánto ha costado.
    d.piel.forEach((c, i) => fx.tras(i * 60, () => {
      fx.animar('polvo-meadow', c.x * T + 8, c.y * T + 8, { capa: 'debajo' });
      fx.marcar(c.x, c.y, PIEDRA[1], 320);
    }));
    fx.rotular(`−${d.piel.length}`, x, y - 10, '#ff9a7a', { tam: 0.95, dura: 900 });
  },
  'jefe-derrota'(fx, d, x, y) {
    fx.pendientes = [];
    memoria(fx).latido = -900;
    fx.animar('hondon-libre', x, y, { capa: 'debajo' });
    fx.tras(90, () => fx.animar('haz-trampilla', x, y - 24));
    fx.tras(220, () => fx.animar('hondon-libre', x, y, { capa: 'debajo' }));
    fx.soltar(24, x, y, { colores: TRAMPILLA, vel: 130, vida: 800, tam: 3, cae: -20 });
    fx.soltar(14, x, y, { colores: MARFIL, vel: 90, vida: 700 });
    fx.temblar(2, 260);
  },
};

cargarHoja(HOJA_URL, FICHA);
sumarEventos(AVISOS, ambienteHondon);
